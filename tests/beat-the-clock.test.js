const test = require("node:test");
const assert = require("node:assert/strict");
const rules = require("../beat-the-clock");
const { registerBeatTheClockRoutes } = require("../beat-the-clock-routes");

test("streak multiplier rises every 3 correct answers, up to ×4", () => {
    assert.deepEqual([0, 1, 2, 3, 5, 6, 8, 9, 20].map(rules.multiplierFor), [1, 1, 1, 2, 2, 3, 3, 4, 4]);
    let totals = { score: 0, streak: 0, bestStreak: 0 };
    const earned = [];
    for (let i = 0; i < 7; i++) {
        totals = rules.applyAnswer(totals, true);
        earned.push(totals.points);
    }
    assert.deepEqual(earned, [10, 10, 10, 20, 20, 20, 30]);
    assert.equal(totals.score, 120);
    totals = rules.applyAnswer(totals, false);
    assert.equal(totals.streak, 0);
    assert.equal(totals.bestStreak, 7);
    assert.equal(totals.score, 120);
});

test("questions go from easy to hard and need at least 10", () => {
    const bank = [
        ...Array.from({ length: 4 }, (_, i) => ({ _id: `h${i}`, difficulty: "Hard" })),
        ...Array.from({ length: 4 }, (_, i) => ({ _id: `e${i}`, difficulty: "Easy" })),
        ...Array.from({ length: 4 }, (_, i) => ({ _id: `m${i}`, difficulty: "Medium" }))
    ];
    const order = rules.orderQuestions(bank);
    assert.equal(order.length, 12);
    assert.ok(order.slice(0, 4).every(id => id.startsWith("e")));
    assert.ok(order.slice(4, 8).every(id => id.startsWith("m")));
    assert.ok(order.slice(8).every(id => id.startsWith("h")));
    assert.equal(rules.orderQuestions(bank.slice(0, 9)), null);
});

test("the clock allows 60 seconds plus a short allowance", () => {
    assert.equal(rules.timeLeftMs(0, 15000), 45000);
    assert.equal(rules.timeLeftMs(0, 70000), 0);
    assert.equal(rules.answeredInTime(0, 61500), true);
    assert.equal(rules.answeredInTime(0, 62500), false);
});

function setUp(questionCount = 12) {
    const questions = Array.from({ length: questionCount }, (_, i) => ({
        _id: String(i).padStart(24, "0"), subject: "Physics", question: `Q${i}`,
        optionA: "a", optionB: "b", optionC: "c", optionD: "d", answer: "C", explanation: `E${i}`, difficulty: "", image: ""
    }));
    const lean = value => ({ lean: async () => value });
    const Question = {
        find: filter => lean(questions.filter(q => (!filter.subject || q.subject === filter.subject) &&
            (!filter._id || filter._id.$in.map(String).includes(q._id)))),
        findById: id => lean(questions.find(q => q._id === String(id)) || null),
        aggregate: async () => [{ _id: "Physics", count: questions.length }]
    };
    const sessions = [];
    const GameSession = {
        create: async data => {
            const doc = { _id: "b".repeat(24), step: 1, status: "playing", score: 0, streak: 0, bestStreak: 0, answers: [], ...data };
            sessions.push(doc);
            return { ...doc };
        },
        findById: async id => { const d = sessions.find(s => s._id === String(id)); return d ? { ...d } : null; },
        findOneAndUpdate: async (filter, update) => {
            const d = sessions.find(s => s._id === String(filter._id) && s.status === filter.status && (filter.step === undefined || s.step === filter.step));
            if (!d) return null;
            Object.assign(d, update.$set || {});
            for (const [k, v] of Object.entries(update.$push || {})) d[k] = [...d[k], v];
            return { ...d };
        },
        aggregate: async () => sessions.filter(s => s.status === "finished").map(s => ({ _id: s.playerKey, playerName: s.playerName, score: s.score, bestStreak: s.bestStreak, subject: s.subject }))
    };
    const routes = {};
    const app = { get: (p, h) => { routes[`GET ${p}`] = h; }, post: (p, h) => { routes[`POST ${p}`] = h; } };
    const studentIdentity = { resolve: async (req, name) => ({ ok: true, studentKey: name.toLowerCase(), studentName: name, signedIn: false }) };
    registerBeatTheClockRoutes(app, { Question, GameSession, studentIdentity, databaseReady: Promise.resolve(true) });
    async function call(method, path, { params = {}, body = {}, query = {} } = {}) {
        let out;
        const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(d) { out = { status: this.statusCode, data: d }; return this; } };
        await routes[`${method} ${path}`]({ params, body, query, ip: "1.1.1.1" }, res);
        return out;
    }
    return { call, sessions };
}

test("a round scores on the server, keeps answers secret, and ends with a review", async () => {
    const { call, sessions } = setUp();
    const start = await call("POST", "/game/clock/start", { body: { subject: "Physics", playerName: "Ada" } });
    assert.equal(start.status, 200);
    assert.equal(start.data.question.number, 1);
    assert.equal(start.data.question.answer, undefined);
    const id = start.data.state.sessionId;

    const picks = ["C", "C", "C", "C", "A", ""];
    let last;
    for (let i = 0; i < picks.length; i++) {
        last = await call("POST", "/game/clock/:id/answer", { params: { id }, body: { number: i + 1, option: picks[i] } });
        assert.equal(last.data.answer, "C");
    }
    assert.equal(last.data.state.score, 50); // 10 + 10 + 10 + 20
    assert.equal(last.data.state.streak, 0);
    assert.equal(last.data.state.bestStreak, 4);

    const repeat = await call("POST", "/game/clock/:id/answer", { params: { id }, body: { number: 6, option: "C" } });
    assert.equal(repeat.status, 409);

    const early = await call("POST", "/game/clock/:id/finish", { params: { id } });
    assert.equal(early.status, 409);

    sessions[0].questionStartedAt = new Date(Date.now() - 61000);
    const done = await call("POST", "/game/clock/:id/finish", { params: { id } });
    assert.equal(done.data.state.status, "finished");
    assert.equal(done.data.review.length, 6);
    assert.equal(done.data.review[4].chosen, "A");
    // Questions are shuffled, so check that each review item carries its own question's explanation.
    for (const item of done.data.review) assert.equal(item.explanation, item.question.replace("Q", "E"));

    const board = await call("GET", "/game/clock-leaderboard");
    assert.equal(board.data.leaders[0].score, 50);
});

test("an answer after the minute is not counted", async () => {
    const { call, sessions } = setUp();
    const { data } = await call("POST", "/game/clock/start", { body: { subject: "Physics", playerName: "Bola" } });
    sessions[0].questionStartedAt = new Date(Date.now() - 65000);
    const late = await call("POST", "/game/clock/:id/answer", { params: { id: data.state.sessionId }, body: { number: 1, option: "C" } });
    assert.equal(late.data.timeUp, true);
    assert.equal(late.data.state.score, 0);
    assert.equal(late.data.state.status, "finished");
});

test("a Millionaire game id cannot be used in Beat the Clock", async () => {
    const { call, sessions } = setUp();
    sessions.push({ _id: "c".repeat(24), game: "millionaire", status: "playing", step: 1, answers: [] });
    const res = await call("POST", "/game/clock/:id/answer", { params: { id: "c".repeat(24) }, body: { number: 1, option: "C" } });
    assert.equal(res.status, 404);
});
