const test = require("node:test");
const assert = require("node:assert/strict");
const rules = require("../friend-challenge");
const { registerFriendChallengeRoutes } = require("../friend-challenge-routes");

test("codes are 6 easy-to-read characters", () => {
    for (let i = 0; i < 50; i++) {
        const code = rules.makeCode();
        assert.match(code, /^[A-HJKMNP-Z2-9]{6}$/);
        assert.equal(rules.normalizeCode(code.toLowerCase()), code);
    }
    assert.equal(rules.normalizeCode(" k7p-3qx "), "K7P3QX");
    assert.equal(rules.normalizeCode("K7P3Q0"), "");   // 0 is never used
    assert.equal(rules.normalizeCode("K7P3Q"), "");
});

test("ten questions, from easy to hard where difficulty is known", () => {
    const bank = [
        ...Array.from({ length: 5 }, (_, i) => ({ _id: `h${i}`, difficulty: "Hard" })),
        ...Array.from({ length: 5 }, (_, i) => ({ _id: `e${i}`, difficulty: "Easy" })),
        ...Array.from({ length: 5 }, (_, i) => ({ _id: `m${i}`, difficulty: "Medium" }))
    ];
    const picked = rules.pickChallengeQuestions(bank);
    assert.equal(picked.length, 10);
    assert.equal(new Set(picked).size, 10);
    assert.ok(picked.slice(0, 3).every(id => id.startsWith("e")));
    assert.ok(picked.slice(-3).every(id => id.startsWith("h")));

    const unmarked = Array.from({ length: 10 }, (_, i) => ({ _id: `u${i}` }));
    assert.equal(new Set(rules.pickChallengeQuestions(unmarked)).size, 10);
    assert.equal(rules.pickChallengeQuestions(unmarked.slice(0, 9)), null);
});

test("ranking: higher score first, then the faster player", () => {
    const ranked = rules.rankPlays([
        { playerName: "A", score: 7, totalMs: 90000 },
        { playerName: "B", score: 8, totalMs: 120000 },
        { playerName: "C", score: 7, totalMs: 60000 }
    ]);
    assert.deepEqual(ranked.map(p => p.playerName), ["B", "C", "A"]);
    assert.equal(rules.answerTimeMs(0, 50000), 20000);
    assert.equal(rules.answerTimeMs(0, 4000), 4000);
});

function setUp() {
    const questions = Array.from({ length: 12 }, (_, i) => ({
        _id: String(i).padStart(24, "0"), subject: "Biology", question: `Q${i}`,
        optionA: "a", optionB: "b", optionC: "c", optionD: "d", answer: "D", explanation: `E${i}`, difficulty: "", image: ""
    }));
    const lean = value => ({ lean: async () => value });
    const match = (doc, filter) => Object.entries(filter).every(([k, v]) => {
        if (v && typeof v === "object" && "$ne" in v) return doc[k] !== v.$ne;
        if (v && typeof v === "object" && "$in" in v) return v.$in.map(String).includes(String(doc[k]));
        return String(doc[k]) === String(v);
    });
    const Question = {
        find: filter => lean(questions.filter(q => match(q, filter))),
        findById: id => lean(questions.find(q => q._id === String(id)) || null),
        aggregate: async () => [{ _id: "Biology", count: 12 }]
    };
    let nextId = 1;
    const sessions = [];
    const GameSession = {
        create: async data => {
            const doc = { _id: String(nextId++).padStart(24, "a"), step: 1, status: "playing", score: 0, totalMs: 0, answers: [], waitingForNext: false, ...data,
                questions: data.questions.map(String) };
            sessions.push(doc);
            return { ...doc };
        },
        findById: async id => { const d = sessions.find(s => s._id === String(id)); return d ? { ...d } : null; },
        findOne: filter => {
            const d = sessions.find(s => match(s, filter));
            const value = d ? { ...d } : null;
            return { lean: async () => value, then: (ok, bad) => Promise.resolve(value).then(ok, bad) };
        },
        find: filter => lean(sessions.filter(s => match(s, filter)).map(s => ({ ...s }))),
        findOneAndUpdate: async (filter, update) => {
            const d = sessions.find(s => match(s, filter));
            if (!d) return null;
            Object.assign(d, update.$set || {});
            for (const [k, v] of Object.entries(update.$push || {})) d[k] = [...d[k], v];
            return { ...d };
        }
    };
    const challenges = [];
    const Challenge = {
        exists: async filter => challenges.some(c => match(c, filter)),
        create: async data => { const c = { ready: false, ...data }; challenges.push(c); return { ...c }; },
        findOne: filter => lean(challenges.find(c => match(c, filter)) || null),
        updateOne: async (filter, update) => { const c = challenges.find(x => match(x, filter)); if (c) Object.assign(c, update.$set); }
    };
    const routes = {};
    const app = { get: (p, h) => { routes[`GET ${p}`] = h; }, post: (p, h) => { routes[`POST ${p}`] = h; } };
    const studentIdentity = { resolve: async (req, name) => ({ ok: true, studentKey: name.toLowerCase(), studentName: name, signedIn: false }) };
    registerFriendChallengeRoutes(app, { Question, GameSession, Challenge, studentIdentity, databaseReady: Promise.resolve(true) });
    async function call(method, path, { params = {}, body = {} } = {}) {
        let out;
        const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(d) { out = { status: this.statusCode, data: d }; return this; } };
        await routes[`${method} ${path}`]({ params, body, query: {}, ip: "1.1.1.1" }, res);
        return out;
    }
    return { call, sessions, challenges };
}

async function playAll(call, id, picks) {
    let last;
    for (let n = 1; n <= picks.length; n++) {
        last = await call("POST", "/game/challenge/:id/answer", { params: { id }, body: { number: n, option: picks[n - 1] } });
        assert.equal(last.status, 200, `question ${n}: ${JSON.stringify(last.data)}`);
        if (n < picks.length) {
            const next = await call("POST", "/game/challenge/:id/next", { params: { id } });
            assert.equal(next.data.question.number, n + 1);
        }
    }
    return last;
}

test("create, share, accept and compare: the full challenge", async () => {
    const { call, challenges } = setUp();
    const created = await call("POST", "/game/challenge/create", { body: { subject: "Biology", playerName: "Ada" } });
    assert.equal(created.status, 200);
    assert.equal(created.data.question.answer, undefined);
    const code = created.data.state.code;
    assert.match(code, /^[A-Z2-9]{6}$/);

    // Friends cannot join until Ada has finished.
    const early = await call("POST", "/game/challenge/join", { body: { code, playerName: "Bayo" } });
    assert.equal(early.status, 409);

    // A question cannot be answered twice, and the next question waits for "next".
    const first = await call("POST", "/game/challenge/:id/answer", { params: { id: created.data.state.sessionId }, body: { number: 1, option: "D" } });
    assert.equal(first.data.correct, true);
    const twice = await call("POST", "/game/challenge/:id/answer", { params: { id: created.data.state.sessionId }, body: { number: 1, option: "D" } });
    assert.equal(twice.status, 409);
    await call("POST", "/game/challenge/:id/next", { params: { id: created.data.state.sessionId } });
    const adaPicks = ["D", "D", "D", "A", "D", "D", "B", "D", "D"];
    let last;
    for (let n = 2; n <= 10; n++) {
        last = await call("POST", "/game/challenge/:id/answer", { params: { id: created.data.state.sessionId }, body: { number: n, option: adaPicks[n - 2] } });
        if (n < 10) await call("POST", "/game/challenge/:id/next", { params: { id: created.data.state.sessionId } });
    }
    assert.equal(last.data.state.score, 8);
    assert.equal(last.data.results.code, code);
    assert.equal(challenges[0].ready, true);

    // Ada cannot accept her own challenge.
    const own = await call("POST", "/game/challenge/join", { body: { code: code.toLowerCase(), playerName: "ada" } });
    assert.equal(own.status, 409);

    const info = await call("GET", "/game/challenge/code/:code", { params: { code } });
    assert.equal(info.data.creatorName, "Ada");
    assert.equal(info.data.creatorScore, 8);

    const joined = await call("POST", "/game/challenge/join", { body: { code, playerName: "Bayo" } });
    assert.equal(joined.status, 200);
    const bayo = await playAll(call, joined.data.state.sessionId, Array(10).fill("D"));
    assert.equal(bayo.data.state.score, 10);
    const r = bayo.data.results;
    assert.equal(r.creatorScore, 8);
    assert.deepEqual(r.players.map(p => p.playerName), ["Bayo", "Ada"]);
    assert.equal(r.review.length, 10);
    assert.equal(r.review[4].creatorChosen, "A");
    assert.equal(r.review[4].creatorCorrect, false);

    const again = await call("POST", "/game/challenge/join", { body: { code, playerName: "Bayo" } });
    assert.equal(again.status, 409);
});

test("late answers count as time up, and expired or unknown codes are refused", async () => {
    const { call, sessions, challenges } = setUp();
    const created = await call("POST", "/game/challenge/create", { body: { subject: "Biology", playerName: "Chi" } });
    sessions[0].questionStartedAt = new Date(Date.now() - 30000);
    const late = await call("POST", "/game/challenge/:id/answer", { params: { id: created.data.state.sessionId }, body: { number: 1, option: "D" } });
    assert.equal(late.data.correct, false);
    assert.equal(late.data.timedOut, true);

    challenges[0].ready = true;
    challenges[0].expiresAt = new Date(Date.now() - 1000);
    const expired = await call("POST", "/game/challenge/join", { body: { code: challenges[0].code, playerName: "Dayo" } });
    assert.equal(expired.status, 410);
    const unknown = await call("POST", "/game/challenge/join", { body: { code: "ZZZZZZ", playerName: "Dayo" } });
    assert.equal(unknown.status, 404);
});
