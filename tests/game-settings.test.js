const test = require("node:test");
const assert = require("node:assert/strict");
const settingsLib = require("../game-settings");
const { registerGameSettingsRoutes } = require("../game-settings-routes");
const { registerMillionaireRoutes } = require("../millionaire-routes");
const { registerBeatTheClockRoutes } = require("../beat-the-clock-routes");
const { registerFriendChallengeRoutes } = require("../friend-challenge-routes");
const { registerThreeLivesRoutes } = require("../three-lives-routes");
const { registerDailyChallengeRoutes } = require("../daily-challenge-routes");

// ---------- settings rules ----------
test("settings: defaults, broken saved values, and checks on what the admin types", () => {
    const d = settingsLib.defaults();
    assert.equal(d.games.millionaire.seconds, 30);
    assert.equal(d.games.clock.seconds, 60);
    assert.equal(d.games.map.seconds, 15);
    assert.equal(d.millionaire.ladder[14], 5000000);
    assert.equal(d.millionaire.prizeUnit, "naira");

    const fixed = settingsLib.normalize({ games: { lives: { seconds: 999, enabled: false, subjects: ["Physics", "Physics", 3, " "] }, map: { subjects: ["x"] } }, millionaire: { ladder: [1, 2], prizeUnit: "dollars" } });
    assert.equal(fixed.games.lives.seconds, 20);
    assert.equal(fixed.games.lives.enabled, false);
    assert.deepEqual(fixed.games.lives.subjects, ["Physics"]);
    assert.deepEqual(fixed.games.map.subjects, []);
    assert.equal(fixed.millionaire.ladder.length, 15);
    assert.equal(fixed.millionaire.prizeUnit, "naira");

    const bad = settingsLib.defaults();
    bad.games.clock.seconds = 20;
    assert.match(settingsLib.validate(bad).error, /Beat the Clock: time must be .*30 to 300/);
    const badLadder = settingsLib.defaults();
    badLadder.millionaire.ladder[4] = 10;
    assert.match(settingsLib.validate(badLadder).error, /15 prize amounts/);
    assert.ok(settingsLib.validate(settingsLib.defaults()).settings);
});

test("settings store: reads once every few seconds, falls back to defaults if the database fails", async () => {
    let reads = 0;
    let saved = null;
    const GameSetting = {
        findOne: () => ({ lean: async () => { reads++; return saved; } }),
        findOneAndUpdate: async (filter, update) => { saved = { key: filter.key, value: update.$set.value }; return saved; }
    };
    const store = settingsLib.createGameSettingsStore({ GameSetting, cacheMs: 5000 });
    assert.equal((await store.get(1000)).games.daily.seconds, 20);
    await store.get(2000);
    assert.equal(reads, 1);
    const next = settingsLib.defaults();
    next.games.daily.seconds = 30;
    await store.save(next);
    assert.equal((await store.game("daily")).seconds, 30);

    const broken = settingsLib.createGameSettingsStore({ GameSetting: { findOne: () => ({ lean: async () => { throw new Error("down"); } }) } });
    assert.equal((await broken.get()).games.millionaire.seconds, 30);
});

// ---------- small in-memory database ----------
function fakeDb() {
    const questions = [];
    for (let i = 0; i < 30; i++) {
        questions.push({ _id: String(i).padStart(24, "0"), subject: "Physics", question: `Q${i}`, optionA: "a", optionB: "b", optionC: "c", optionD: "d",
            answer: "A", explanation: "", difficulty: ["Easy", "Medium", "Hard"][i % 3], image: "" });
    }
    for (let i = 0; i < 3; i++) {
        questions.push({ _id: String(100 + i).padStart(24, "0"), subject: "Tiny", question: `T${i}`, optionA: "a", optionB: "b", optionC: "c", optionD: "d",
            answer: "A", explanation: "", difficulty: "Easy", image: "" });
    }
    const match = (doc, filter) => Object.entries(filter).every(([k, v]) => {
        if (v && typeof v === "object" && "$ne" in v) return Array.isArray(doc[k]) ? !doc[k].includes(v.$ne) : doc[k] !== v.$ne;
        if (v && typeof v === "object" && "$in" in v) return v.$in.map(String).includes(String(doc[k]));
        if (v && typeof v === "object" && "$gte" in v) return doc[k] >= v.$gte;
        return String(doc[k]) === String(v);
    });
    const query = value => ({ lean: async () => value, then: (ok, bad) => Promise.resolve(value).then(ok, bad) });
    const Question = {
        find: filter => query(questions.filter(q => match(q, filter))),
        findById: id => query(questions.find(q => q._id === String(id)) || null),
        aggregate: async stages => {
            const counts = new Map();
            for (const q of questions) counts.set(q.subject, (counts.get(q.subject) || 0) + 1);
            const min = ((stages.find(s => s.$match) || {}).$match || {}).count;
            return [...counts].map(([_id, count]) => ({ _id, count })).filter(g => !min || g.count >= min.$gte).sort((a, b) => a._id.localeCompare(b._id));
        }
    };
    let next = 1;
    const sessions = [];
    const copy = d => (d ? { ...d, answers: [...d.answers], lifelinesUsed: [...d.lifelinesUsed] } : null);
    const GameSession = {
        create: async data => {
            const doc = { _id: String(next++).padStart(24, "a"), step: 1, status: "playing", score: 0, totalMs: 0, lives: 3, streak: 0, bestStreak: 0,
                winnings: 0, answers: [], lifelinesUsed: [], hiddenOptions: [], waitingForNext: false, dailyDate: "", ...data, questions: data.questions.map(String) };
            sessions.push(doc);
            return copy(doc);
        },
        findById: id => query(copy(sessions.find(s => s._id === String(id)))),
        findOne: filter => query(copy(sessions.find(s => match(s, filter)))),
        find: filter => query(sessions.filter(s => match(s, filter)).map(copy)),
        distinct: async (field, filter) => [...new Set(sessions.filter(s => match(s, filter)).map(s => s[field]))],
        findOneAndUpdate: async (filter, update) => {
            const d = sessions.find(s => match(s, filter));
            if (!d) return null;
            Object.assign(d, update.$set || {});
            for (const [k, v] of Object.entries(update.$push || {})) d[k] = [...(d[k] || []), v];
            return copy(d);
        },
        aggregate: async () => []
    };
    const challenges = [];
    const Challenge = {
        exists: async filter => challenges.some(c => match(c, filter)),
        create: async data => { const doc = { ready: false, ...data }; challenges.push(doc); return doc; },
        findOne: filter => query(challenges.find(c => match(c, filter)) || null),
        updateOne: async (filter, update) => { const c = challenges.find(x => match(x, filter)); if (c) Object.assign(c, update.$set || {}); }
    };
    const sets = [];
    const DailySet = {
        findOne: filter => query(sets.find(s => match(s, filter)) || null),
        find: filter => query(sets.filter(s => match(s, filter))),
        create: async data => { const doc = { createdAt: new Date(), ...data }; sets.push(doc); return doc; }
    };
    return { Question, GameSession, Challenge, DailySet, sessions };
}

function fakeApp() {
    const routes = {};
    const add = method => (path, ...handlers) => { routes[`${method} ${path}`] = handlers; };
    const app = { get: add("GET"), post: add("POST"), put: add("PUT") };
    async function call(method, path, { params = {}, body = {}, query = {}, admin = true } = {}) {
        let out;
        const res = {
            statusCode: 200,
            status(c) { this.statusCode = c; return this; },
            set() { return this; },
            json(d) { out = { status: this.statusCode, data: d }; return this; }
        };
        const req = { params, body, query, ip: "1.1.1.1", admin };
        const handlers = routes[`${method} ${path}`];
        for (const handler of handlers) {
            let nextCalled = false;
            await handler(req, res, () => { nextCalled = true; });
            if (!nextCalled && handlers.indexOf(handler) < handlers.length - 1) break;
        }
        return out;
    }
    return { app, call };
}

const adminAuth = {
    requireAdmin: (req, res, next) => (req.admin ? next() : res.status(401).json({ success: false, message: "Unauthorized" }))
};
const studentIdentity = {
    resolve: async (req, name) => (name ? { ok: true, studentKey: String(name).toLowerCase(), studentName: name, signedIn: false }
        : { ok: false, status: 400, message: "Enter the student's name." })
};

function setup() {
    const db = fakeDb();
    let saved = null;
    const GameSetting = {
        findOne: () => ({ lean: async () => saved }),
        findOneAndUpdate: async (filter, update) => { saved = { key: filter.key, value: update.$set.value }; return saved; }
    };
    const gameSettings = settingsLib.createGameSettingsStore({ GameSetting, cacheMs: 0 });
    const { app, call } = fakeApp();
    const deps = { ...db, studentIdentity, databaseReady: Promise.resolve(true), gameSettings };
    registerGameSettingsRoutes(app, { gameSettings, adminAuth, Question: db.Question, databaseReady: Promise.resolve(true) });
    registerMillionaireRoutes(app, deps);
    registerBeatTheClockRoutes(app, deps);
    registerFriendChallengeRoutes(app, deps);
    registerThreeLivesRoutes(app, deps);
    registerDailyChallengeRoutes(app, deps);
    return { db, call };
}

async function saveSettings(call, change) {
    const current = (await call("GET", "/admin/game-settings")).data.settings;
    change(current);
    return call("PUT", "/admin/game-settings", { body: current });
}

// ---------- through the routes ----------
test("only admins can read or save the settings; bad values are refused", async () => {
    const { call } = setup();
    assert.equal((await call("GET", "/admin/game-settings", { admin: false })).status, 401);
    assert.equal((await call("PUT", "/admin/game-settings", { admin: false, body: {} })).status, 401);
    const got = (await call("GET", "/admin/game-settings")).data;
    assert.equal(got.games.length, 6);
    assert.deepEqual(got.subjects, [{ name: "Physics", questions: 30 }, { name: "Tiny", questions: 3 }]);
    const bad = await saveSettings(call, s => { s.games.millionaire.seconds = 5; });
    assert.equal(bad.status, 400);
    assert.match(bad.data.message, /GraceLight Millionaire: time must be/);
    const pub = (await call("GET", "/game/settings")).data;
    assert.equal(pub.games.millionaire.seconds, 30);
    assert.equal(pub.games.millionaire.subjects, undefined);
});

test("games follow the saved settings", async () => {
    const { db, call } = setup();
    const saved = await saveSettings(call, s => {
        s.games.millionaire.seconds = 45;
        s.millionaire.prizeUnit = "points";
        s.millionaire.ladder = s.millionaire.ladder.map(n => n / 1000);
        s.games.clock.enabled = false;
        s.games.lives.subjects = ["Tiny"];
        s.games.daily.seconds = 25;
        s.games.map.seconds = 25;
    });
    assert.equal(saved.status, 200);
    assert.equal((await call("GET", "/game/settings")).data.games.map.seconds, 25);

    // Millionaire: 45 seconds a question, points ladder, +30s for one question only.
    const subs = (await call("GET", "/game/millionaire/subjects")).data;
    assert.equal(subs.prizeUnit, "points");
    assert.equal(subs.ladder[0], 5);
    const start = await call("POST", "/game/millionaire/start", { body: { subject: "Physics", playerName: "Ada" } });
    const id = start.data.state.sessionId;
    assert.equal(start.data.question.allowedSeconds, 45);
    const plus = await call("POST", "/game/millionaire/:id/lifeline", { params: { id }, body: { type: "time" } });
    assert.ok(plus.data.question.secondsLeft >= 74 && plus.data.question.secondsLeft <= 75);
    const first = await call("POST", "/game/millionaire/:id/answer", { params: { id }, body: { step: 1, option: "A" } });
    assert.equal(first.data.correct, true);
    assert.equal(first.data.state.winnings, 5);
    assert.equal(first.data.next.allowedSeconds, 45);
    db.sessions.find(s => s._id === id).questionStartedAt = new Date(Date.now() - 44000);
    assert.equal((await call("POST", "/game/millionaire/:id/answer", { params: { id }, body: { step: 2, option: "A" } })).data.correct, true);

    // Beat the Clock is switched off.
    const off = await call("POST", "/game/clock/start", { body: { subject: "Physics", playerName: "Ada" } });
    assert.equal(off.status, 403);
    assert.match(off.data.message, /switched off/);
    assert.equal((await call("GET", "/game/clock/subjects")).data.enabled, false);

    // Three Lives only allows "Tiny", which has too few questions.
    assert.deepEqual((await call("GET", "/game/lives/subjects")).data.subjects, []);
    const notAllowed = await call("POST", "/game/lives/start", { body: { subject: "Physics", playerName: "Ada" } });
    assert.equal(notAllowed.status, 400);
    assert.match(notAllowed.data.message, /isn't available in this game/);

    // Daily: 25 seconds, so an answer at 24 seconds counts.
    const d = await call("POST", "/game/daily/start", { body: { subject: "Physics", playerName: "Ada" } });
    assert.equal(d.data.question.allowedSeconds, 25);
    db.sessions.find(s => s._id === d.data.state.sessionId).questionStartedAt = new Date(Date.now() - 24000);
    const answer = await call("POST", "/game/daily/:id/answer", { params: { id: d.data.state.sessionId }, body: { number: 1, option: "A" } });
    assert.equal(answer.data.correct, true);
    assert.equal(answer.data.timedOut, false);
});

test("challenge: friends get the creator's time, even if the admin changes it later", async () => {
    const { call } = setup();
    await saveSettings(call, s => { s.games.challenge.seconds = 40; });
    const created = await call("POST", "/game/challenge/create", { body: { subject: "Physics", playerName: "Ada" } });
    const id = created.data.state.sessionId;
    assert.equal(created.data.question.allowedSeconds, 40);
    for (let n = 1; n <= 10; n++) {
        await call("POST", "/game/challenge/:id/answer", { params: { id }, body: { number: n, option: "A" } });
        if (n < 10) await call("POST", "/game/challenge/:id/next", { params: { id } });
    }
    await saveSettings(call, s => { s.games.challenge.seconds = 15; });
    const joined = await call("POST", "/game/challenge/join", { body: { code: created.data.state.code, playerName: "Bayo" } });
    assert.equal(joined.status, 200, JSON.stringify(joined.data));
    assert.equal(joined.data.question.allowedSeconds, 40);
    const fresh = await call("POST", "/game/challenge/create", { body: { subject: "Physics", playerName: "Chidi" } });
    assert.equal(fresh.data.question.allowedSeconds, 15);
});
