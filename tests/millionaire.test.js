const test = require("node:test");
const assert = require("node:assert/strict");
const rules = require("../millionaire");
const { registerMillionaireRoutes } = require("../millionaire-routes");
const { normalizeDifficulty, splitNewAndExisting, validateQuestionRows } = require("../question-import");

// A repeatable "random" number generator for tests.
function seeded(seed = 1) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
}

test("prize ladder and safe amounts", () => {
    assert.equal(rules.LADDER.length, 15);
    assert.equal(rules.prizeFor(0), 0);
    assert.equal(rules.prizeFor(5), 50000);
    assert.equal(rules.prizeFor(15), 5000000);
    assert.equal(rules.prizeAfterWrong(1), 0);
    assert.equal(rules.prizeAfterWrong(5), 0);
    assert.equal(rules.prizeAfterWrong(6), 50000);
    assert.equal(rules.prizeAfterWrong(10), 50000);
    assert.equal(rules.prizeAfterWrong(11), 500000);
    assert.equal(rules.prizeAfterWrong(15), 500000);
    assert.deepEqual([1, 5, 6, 10, 11, 15].map(rules.levelForStep), ["Easy", "Easy", "Medium", "Medium", "Hard", "Hard"]);
});

test("questions are picked by level, with unmarked questions as a fallback", () => {
    const bank = [];
    for (let i = 0; i < 6; i++) bank.push({ _id: `e${i}`, difficulty: "Easy" });
    for (let i = 0; i < 6; i++) bank.push({ _id: `m${i}`, difficulty: "Medium" });
    for (let i = 0; i < 6; i++) bank.push({ _id: `h${i}`, difficulty: "Hard" });
    const picked = rules.pickQuestions(bank, seeded(3));
    assert.equal(picked.length, 15);
    assert.equal(new Set(picked).size, 15);
    assert.ok(picked.slice(0, 5).every(id => id.startsWith("e")));
    assert.ok(picked.slice(5, 10).every(id => id.startsWith("m")));
    assert.ok(picked.slice(10).every(id => id.startsWith("h")));

    const unmarked = Array.from({ length: 15 }, (_, i) => ({ _id: `u${i}` }));
    assert.equal(new Set(rules.pickQuestions(unmarked, seeded(5))).size, 15);
    assert.equal(rules.pickQuestions(unmarked.slice(0, 14)), null);
});

test("swap avoids used questions and prefers the same level", () => {
    const bank = [{ _id: "a", difficulty: "Hard" }, { _id: "b", difficulty: "Easy" }, { _id: "c", difficulty: "Hard" }];
    assert.equal(rules.pickSwap(bank, ["a"], 12, seeded(2)), "c");
    assert.equal(rules.pickSwap(bank, ["a", "c"], 12, seeded(2)), "b");
    assert.equal(rules.pickSwap(bank, ["a", "b", "c"], 12), null);
});

test("50:50 hides two wrong options and never the answer", () => {
    for (let seed = 1; seed < 30; seed++) {
        const hidden = rules.fiftyFifty("C", seeded(seed));
        assert.equal(hidden.length, 2);
        assert.ok(!hidden.includes("C"));
    }
});

test("answers are accepted within the time plus a short allowance", () => {
    assert.equal(rules.answeredInTime(0, 30, 34000), true);
    assert.equal(rules.answeredInTime(0, 30, 36000), false);
    assert.equal(rules.answeredInTime(0, 60, 64000), true);
});

test("difficulty column is read from upload files", () => {
    assert.deepEqual(["Easy", "m", " HARD ", "difficult", "", "tough"].map(normalizeDifficulty), ["Easy", "Medium", "Hard", "Hard", "", ""]);
    const { questions } = validateQuestionRows([{
        Subject: "Physics", Topic: "T", Question: "Q?", OptionA: "1", OptionB: "2", OptionC: "3", OptionD: "4",
        CorrectAnswer: "A", Difficulty: "Medium"
    }]);
    assert.equal(questions[0].difficulty, "Medium");
});

test("re-uploading a file updates existing questions instead of copying them", () => {
    const q = (question, extra = {}) => ({ subject: "CRS", question, optionA: "a", optionB: "b", optionC: "c", optionD: "d", answer: "A", explanation: "", difficulty: "", ...extra });
    const existing = [{ _id: "x1", ...q("Who led Israel?") }];
    const { fresh, updates, unchanged } = splitNewAndExisting([
        q("  who led   ISRAEL? ", { difficulty: "Easy" }),
        q("A new question"),
        q("A new question"),
        q("Who led Israel?")
    ], existing);
    assert.equal(fresh.length, 1);
    assert.equal(fresh[0].question, "A new question");
    assert.deepEqual(updates, [{ updateOne: { filter: { _id: "x1" }, update: { $set: { difficulty: "Easy" } } } }]);
    assert.equal(unchanged, 2);

    // Same wording but different options is a different question.
    const other = splitNewAndExisting([q("Who led Israel?", { optionD: "z" })], existing);
    assert.equal(other.fresh.length, 1);
});

// ---- A full game through the routes, using small in-memory stand-ins for the database ----

function fakeDatabase(questionCount = 20) {
    const questions = [];
    for (let i = 0; i < questionCount; i++) {
        const difficulty = i < 7 ? "Easy" : i < 14 ? "Medium" : "Hard";
        questions.push({
            _id: String(i).padStart(24, "0"), subject: "CRS", question: `Question ${i}`,
            optionA: "a", optionB: "b", optionC: "c", optionD: "d", answer: "B", explanation: `Because ${i}`, difficulty, image: ""
        });
    }
    const byId = id => questions.find(question => question._id === String(id));
    const lean = value => ({ lean: async () => value });
    const Question = {
        find: (filter) => lean(questions.filter(question => {
            if (filter.subject && question.subject !== filter.subject) return false;
            if (filter._id && filter._id.$in) return filter._id.$in.map(String).includes(question._id);
            return true;
        })),
        findById: (id) => lean(byId(id) || null),
        aggregate: async () => [{ _id: "CRS", count: questions.length }]
    };

    const sessions = [];
    const asDoc = data => ({ ...data });
    const GameSession = {
        create: async data => {
            const doc = asDoc({
                _id: "a".repeat(24), step: 1, status: "playing", winnings: 0, lifelinesUsed: [], hiddenOptions: [], answers: [],
                ...data, questions: data.questions.map(String)
            });
            sessions.push(doc);
            return asDoc(doc);
        },
        findById: async id => { const doc = sessions.find(s => s._id === id); return doc ? asDoc(doc) : null; },
        findOneAndUpdate: async (filter, update) => {
            const doc = sessions.find(s => s._id === String(filter._id) && s.status === filter.status && s.step === filter.step &&
                (!filter.lifelinesUsed || !s.lifelinesUsed.includes(filter.lifelinesUsed.$ne)));
            if (!doc) return null;
            Object.assign(doc, update.$set || {});
            for (const [key, value] of Object.entries(update.$push || {})) doc[key] = [...doc[key], value];
            if (doc.questions) doc.questions = doc.questions.map(String);
            return asDoc(doc);
        },
        aggregate: async () => sessions.filter(s => s.status !== "playing").map(s => ({ _id: s.playerKey, playerName: s.playerName, winnings: s.winnings, subject: s.subject, games: 1 }))
    };
    return { Question, GameSession, sessions };
}

function fakeApp() {
    const routes = {};
    const app = {
        get: (path, handler) => { routes[`GET ${path}`] = handler; },
        post: (path, handler) => { routes[`POST ${path}`] = handler; }
    };
    async function call(method, path, { params = {}, body = {}, query = {} } = {}) {
        let result;
        const res = {
            statusCode: 200,
            status(code) { this.statusCode = code; return this; },
            json(data) { result = { status: this.statusCode, data }; return this; }
        };
        await routes[`${method} ${path}`]({ params, body, query, ip: "1.1.1.1" }, res);
        return result;
    }
    return { app, call };
}

function setUp() {
    const db = fakeDatabase();
    const { app, call } = fakeApp();
    const studentIdentity = { resolve: async (req, name) => ({ ok: true, studentKey: String(name).toLowerCase(), studentName: name, signedIn: false }) };
    registerMillionaireRoutes(app, { Question: db.Question, GameSession: db.GameSession, studentIdentity, databaseReady: Promise.resolve(true) });
    return { db, call };
}

test("a full winning game, with the answer kept secret until each question is answered", async () => {
    const { call } = setUp();
    const start = await call("POST", "/game/millionaire/start", { body: { subject: "CRS", playerName: "Ada" } });
    assert.equal(start.status, 200);
    assert.equal(start.data.question.step, 1);
    assert.equal(start.data.question.level, "Easy");
    assert.equal(start.data.question.answer, undefined);
    const id = start.data.state.sessionId;

    let result;
    for (let step = 1; step <= 15; step++) {
        result = await call("POST", "/game/millionaire/:id/answer", { params: { id }, body: { step, option: "b" } });
        assert.equal(result.data.correct, true, `step ${step}`);
        assert.equal(result.data.answer, "B");
        if (step < 15) assert.equal(result.data.next.step, step + 1);
    }
    assert.equal(result.data.state.status, "won");
    assert.equal(result.data.state.winnings, 5000000);
    assert.equal(result.data.review.length, 15);

    const board = await call("GET", "/game/millionaire-leaderboard");
    assert.equal(board.data.leaders[0].playerName, "Ada");
});

test("a wrong answer after question 10 keeps ₦500,000; a repeated answer is refused", async () => {
    const { call } = setUp();
    const { data } = await call("POST", "/game/millionaire/start", { body: { subject: "CRS", playerName: "Bayo" } });
    const id = data.state.sessionId;
    for (let step = 1; step <= 11; step++) {
        await call("POST", "/game/millionaire/:id/answer", { params: { id }, body: { step, option: "B" } });
    }
    const again = await call("POST", "/game/millionaire/:id/answer", { params: { id }, body: { step: 11, option: "B" } });
    assert.equal(again.status, 409);

    const wrong = await call("POST", "/game/millionaire/:id/answer", { params: { id }, body: { step: 12, option: "A" } });
    assert.equal(wrong.data.correct, false);
    assert.equal(wrong.data.state.status, "lost");
    assert.equal(wrong.data.state.winnings, 500000);
    assert.equal(wrong.data.review.at(-1).explanation, wrong.data.explanation);
});

test("lifelines work once each, and walking away keeps the money won", async () => {
    const { call, db } = setUp();
    const { data } = await call("POST", "/game/millionaire/start", { body: { subject: "CRS", playerName: "Chi" } });
    const id = data.state.sessionId;
    await call("POST", "/game/millionaire/:id/answer", { params: { id }, body: { step: 1, option: "B" } });

    const fifty = await call("POST", "/game/millionaire/:id/lifeline", { params: { id }, body: { type: "fifty" } });
    assert.equal(fifty.data.question.hidden.length, 2);
    assert.ok(!fifty.data.question.hidden.includes("B"));
    const twice = await call("POST", "/game/millionaire/:id/lifeline", { params: { id }, body: { type: "fifty" } });
    assert.equal(twice.status, 409);

    const time = await call("POST", "/game/millionaire/:id/lifeline", { params: { id }, body: { type: "time" } });
    assert.equal(time.data.question.allowedSeconds, 60);

    const before = db.sessions[0].questions[1];
    const swap = await call("POST", "/game/millionaire/:id/lifeline", { params: { id }, body: { type: "swap" } });
    assert.notEqual(db.sessions[0].questions[1], before);
    assert.equal(swap.data.question.hidden.length, 0);
    assert.ok(!db.sessions[0].questions.slice(0, 1).includes(db.sessions[0].questions[1]));

    const walk = await call("POST", "/game/millionaire/:id/walk", { params: { id } });
    assert.equal(walk.data.state.status, "walked");
    assert.equal(walk.data.state.winnings, 5000);
    assert.equal(walk.data.review.length, 2);
    assert.equal(walk.data.review[1].correct, null);
});

test("a late answer counts as time up", async () => {
    const { call, db } = setUp();
    const { data } = await call("POST", "/game/millionaire/start", { body: { subject: "CRS", playerName: "Dayo" } });
    db.sessions[0].questionStartedAt = new Date(Date.now() - 40000);
    const late = await call("POST", "/game/millionaire/:id/answer", { params: { id: data.state.sessionId }, body: { step: 1, option: "B" } });
    assert.equal(late.data.correct, false);
    assert.equal(late.data.timedOut, true);
    assert.equal(late.data.state.winnings, 0);
});
