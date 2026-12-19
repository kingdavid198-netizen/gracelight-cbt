const test = require("node:test");
const assert = require("node:assert/strict");
const lives = require("../three-lives");
const daily = require("../daily-challenge");
const { registerThreeLivesRoutes } = require("../three-lives-routes");
const { registerDailyChallengeRoutes } = require("../daily-challenge-routes");

// ---------- rules ----------
test("Three Lives: wrong answers cost a life; every 10 correct earns one back", () => {
    let t = { score: 0, lives: 3 };
    t = lives.applyAnswer(t, false);
    assert.equal(t.lives, 2);
    for (let i = 0; i < 9; i++) t = lives.applyAnswer(t, true);
    assert.equal(t.lives, 2);
    t = lives.applyAnswer(t, true);
    assert.equal(t.score, 10);
    assert.equal(t.lives, 3);
    assert.equal(t.bonusLife, true);
    for (let i = 0; i < 10; i++) t = lives.applyAnswer(t, true);
    assert.equal(t.lives, 3); // never more than 3
    assert.equal(t.bonusLife, false);
    t = lives.applyAnswer(lives.applyAnswer(lives.applyAnswer(t, false), false), false);
    assert.equal(t.lives, 0);
    assert.equal(lives.applyAnswer(t, false).lives, 0);
});

test("Daily Challenge: Nigerian date, streaks and the daily five", () => {
    // 23:30 UTC on 18 December is already 19 December in Nigeria.
    assert.equal(daily.todayInNigeria(Date.UTC(2026, 11, 18, 23, 30)), "2026-12-19");
    assert.equal(daily.todayInNigeria(Date.UTC(2026, 11, 18, 22, 30)), "2026-12-18");
    assert.equal(daily.previousDay("2026-03-01"), "2026-02-28");
    assert.equal(daily.streakFrom(["2026-12-19", "2026-12-18", "2026-12-17", "2026-12-15"], "2026-12-19"), 3);
    assert.equal(daily.streakFrom(["2026-12-18", "2026-12-17"], "2026-12-19"), 2); // today not played yet
    assert.equal(daily.streakFrom(["2026-12-16"], "2026-12-19"), 0);

    const bank = [
        ...Array.from({ length: 4 }, (_, i) => ({ _id: `h${i}`, difficulty: "Hard" })),
        ...Array.from({ length: 4 }, (_, i) => ({ _id: `e${i}`, difficulty: "Easy" })),
        ...Array.from({ length: 4 }, (_, i) => ({ _id: `m${i}`, difficulty: "Medium" }))
    ];
    const five = daily.pickDailyQuestions(bank);
    assert.equal(five.length, 5);
    assert.deepEqual(five.map(id => id[0]), ["e", "e", "m", "m", "h"]);
    // Questions used recently are avoided when there are enough others.
    const recent = ["e0", "e1", "e2", "m0", "m1", "m2", "h0"];
    const fresh = daily.pickDailyQuestions(bank, recent);
    assert.ok(fresh.every(id => !recent.includes(id)));
    assert.equal(daily.pickDailyQuestions(bank.slice(0, 4)), null);
});

// ---------- small in-memory database ----------
function fakeDb(questionCount = 20) {
    const questions = Array.from({ length: questionCount }, (_, i) => ({
        _id: String(i).padStart(24, "0"), subject: "Physics", question: `Q${i}`,
        optionA: "a", optionB: "b", optionC: "c", optionD: "d", answer: "A", explanation: `E${i}`,
        difficulty: ["Easy", "Medium", "Hard"][i % 3], image: ""
    }));
    const match = (doc, filter) => Object.entries(filter).every(([k, v]) => {
        if (v && typeof v === "object" && "$ne" in v) return doc[k] !== v.$ne;
        if (v && typeof v === "object" && "$in" in v) return v.$in.map(String).includes(String(doc[k]));
        if (v && typeof v === "object" && "$gte" in v) return doc[k] >= v.$gte;
        return String(doc[k]) === String(v);
    });
    const query = value => ({ lean: async () => value, then: (ok, bad) => Promise.resolve(value).then(ok, bad) });
    const Question = {
        find: filter => query(questions.filter(q => match(q, filter))),
        findById: id => query(questions.find(q => q._id === String(id)) || null),
        aggregate: async () => [{ _id: "Physics", count: questions.length }]
    };
    let next = 1;
    const sessions = [];
    const copy = d => (d ? { ...d, answers: [...d.answers] } : null);
    const GameSession = {
        create: async data => {
            const doc = { _id: String(next++).padStart(24, "a"), step: 1, status: "playing", score: 0, totalMs: 0, lives: 3,
                answers: [], waitingForNext: false, dailyDate: "", ...data, questions: data.questions.map(String) };
            sessions.push(doc);
            return copy(doc);
        },
        findById: async id => copy(sessions.find(s => s._id === String(id))),
        findOne: filter => query(copy(sessions.find(s => match(s, filter)))),
        find: filter => query(sessions.filter(s => match(s, filter)).map(copy)),
        distinct: async (field, filter) => [...new Set(sessions.filter(s => match(s, filter)).map(s => s[field]))],
        findOneAndUpdate: async (filter, update) => {
            const d = sessions.find(s => match(s, filter));
            if (!d) return null;
            Object.assign(d, update.$set || {});
            for (const [k, v] of Object.entries(update.$push || {})) d[k] = [...d[k], v];
            return copy(d);
        },
        aggregate: async () => sessions.filter(s => s.game === "lives" && s.status === "finished")
            .map(s => ({ _id: s.playerKey, playerName: s.playerName, score: s.score, subject: s.subject }))
    };
    const sets = [];
    const DailySet = {
        findOne: filter => query(sets.find(s => match(s, filter)) || null),
        find: filter => query(sets.filter(s => match(s, filter))),
        create: async data => {
            if (sets.some(s => s.date === data.date && s.subject === data.subject)) { const e = new Error("dup"); e.code = 11000; throw e; }
            const doc = { createdAt: new Date(), ...data };
            sets.push(doc);
            return doc;
        }
    };
    return { Question, GameSession, DailySet, sessions, sets };
}

function fakeApp() {
    const routes = {};
    const app = { get: (p, h) => { routes[`GET ${p}`] = h; }, post: (p, h) => { routes[`POST ${p}`] = h; } };
    async function call(method, path, { params = {}, body = {}, query = {} } = {}) {
        let out;
        const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(d) { out = { status: this.statusCode, data: d }; return this; } };
        await routes[`${method} ${path}`]({ params, body, query, ip: "1.1.1.1" }, res);
        return out;
    }
    return { app, call };
}
const studentIdentity = {
    resolve: async (req, name) => name ? { ok: true, studentKey: String(name).toLowerCase(), studentName: name, signedIn: false }
        : { ok: false, status: 400, message: "Enter the student's name." }
};

// ---------- Three Lives through the routes ----------
test("Three Lives: three wrong answers end the game, with a list of missed questions", async () => {
    const db = fakeDb();
    const { app, call } = fakeApp();
    registerThreeLivesRoutes(app, { ...db, studentIdentity, databaseReady: Promise.resolve(true) });
    const start = await call("POST", "/game/lives/start", { body: { subject: "Physics", playerName: "Ada" } });
    assert.equal(start.data.question.answer, undefined);
    assert.equal(start.data.question.level, "Easy");
    const id = start.data.state.sessionId;
    const picks = ["A", "B", "A", "C", "A", "D"];
    let last;
    for (let n = 1; n <= picks.length; n++) {
        last = await call("POST", "/game/lives/:id/answer", { params: { id }, body: { number: n, option: picks[n - 1] } });
        if (n < picks.length) {
            const again = await call("POST", "/game/lives/:id/answer", { params: { id }, body: { number: n, option: "A" } });
            assert.equal(again.status, 409); // waiting for "next"
            await call("POST", "/game/lives/:id/next", { params: { id } });
        }
    }
    assert.equal(last.data.state.status, "finished");
    assert.equal(last.data.state.lives, 0);
    assert.equal(last.data.state.score, 3);
    assert.equal(last.data.missed.length, 3);
    assert.equal(last.data.missed[0].chosen, "B");
    const board = await call("GET", "/game/lives-leaderboard");
    assert.equal(board.data.leaders[0].score, 3);
});

test("Three Lives: a late answer counts as a lost life", async () => {
    const db = fakeDb();
    const { app, call } = fakeApp();
    registerThreeLivesRoutes(app, { ...db, studentIdentity, databaseReady: Promise.resolve(true) });
    const start = await call("POST", "/game/lives/start", { body: { subject: "Physics", playerName: "Bayo" } });
    db.sessions[0].questionStartedAt = new Date(Date.now() - 30000);
    const late = await call("POST", "/game/lives/:id/answer", { params: { id: start.data.state.sessionId }, body: { number: 1, option: "A" } });
    assert.equal(late.data.correct, false);
    assert.equal(late.data.timedOut, true);
    assert.equal(late.data.state.lives, 2);
});

// ---------- Daily Challenge through the routes ----------
test("Daily Challenge: same five questions for everyone, one play a day, streak and ranking", async () => {
    const db = fakeDb();
    const { app, call } = fakeApp();
    registerDailyChallengeRoutes(app, { ...db, studentIdentity, databaseReady: Promise.resolve(true) });

    const ada = await call("POST", "/game/daily/start", { body: { subject: "Physics", playerName: "Ada" } });
    assert.equal(ada.data.question.total, 5);
    const bayo = await call("POST", "/game/daily/start", { body: { subject: "Physics", playerName: "Bayo" } });
    assert.equal(db.sets.length, 1);
    assert.deepEqual(db.sessions[0].questions, db.sessions[1].questions);

    async function play(id, picks) {
        let last;
        for (let n = 1; n <= 5; n++) {
            last = await call("POST", "/game/daily/:id/answer", { params: { id }, body: { number: n, option: picks[n - 1] } });
            if (n < 5) await call("POST", "/game/daily/:id/next", { params: { id } });
        }
        return last;
    }
    const adaEnd = await play(ada.data.state.sessionId, ["A", "A", "A", "A", "B"]);
    assert.equal(adaEnd.data.state.score, 4);
    assert.equal(adaEnd.data.results.rank, 1);
    assert.equal(adaEnd.data.results.streak, 1);
    assert.equal(adaEnd.data.results.review.length, 5);
    const bayoEnd = await play(bayo.data.state.sessionId, ["A", "A", "A", "A", "A"]);
    assert.equal(bayoEnd.data.results.rank, 1);
    assert.deepEqual(bayoEnd.data.results.leaders.map(l => l.playerName), ["Bayo", "Ada"]);

    // Playing again the same day shows the results instead of a new game.
    const again = await call("POST", "/game/daily/start", { body: { subject: "Physics", playerName: "Ada" } });
    assert.equal(again.data.alreadyPlayed, true);
    assert.equal(again.data.state.score, 4);

    const status = await call("GET", "/game/daily/status", { query: { playerName: "Ada" } });
    assert.equal(status.data.streak, 1);
    assert.equal(status.data.played.Physics, 4);

    // A finished play yesterday makes a two-day streak.
    db.sessions.push({ ...db.sessions[0], _id: "f".repeat(24), dailyDate: daily.previousDay(daily.todayInNigeria()) });
    const status2 = await call("GET", "/game/daily/status", { query: { playerName: "Ada" } });
    assert.equal(status2.data.streak, 2);

    const board = await call("GET", "/game/daily-leaderboard", { query: { subject: "Physics" } });
    assert.equal(board.data.leaders[0].playerName, "Bayo");
});
