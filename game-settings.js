// Admin settings for Play Games: on/off, timings, subjects per game, Millionaire prizes.
// Saved in the GameSetting collection under key "games". Same settings as the GraceLight Learning Centre site.

const millionaire = require("./millionaire");

const KEY = "games";
const GAME_KEYS = ["millionaire", "clock", "challenge", "map", "lives", "daily"];
const SAFE_STEPS = [5, 10];

const GAME_INFO = {
    millionaire: { name: "GraceLight Millionaire", timeLabel: "Seconds per question", minSeconds: 10, maxSeconds: 120, defaultSeconds: 30, usesSubjects: true, minQuestions: 15 },
    clock: { name: "Beat the Clock", timeLabel: "Seconds for the whole round", minSeconds: 30, maxSeconds: 300, defaultSeconds: 60, usesSubjects: true, minQuestions: 10 },
    challenge: { name: "Challenge a Friend", timeLabel: "Seconds per question", minSeconds: 10, maxSeconds: 120, defaultSeconds: 20, usesSubjects: true, minQuestions: 10 },
    map: { name: "Map Quiz", timeLabel: "Seconds per country", minSeconds: 5, maxSeconds: 60, defaultSeconds: 15, usesSubjects: false, minQuestions: 0 },
    lives: { name: "Three Lives", timeLabel: "Seconds per question", minSeconds: 10, maxSeconds: 120, defaultSeconds: 20, usesSubjects: true, minQuestions: 15 },
    daily: { name: "Daily Challenge", timeLabel: "Seconds per question", minSeconds: 10, maxSeconds: 120, defaultSeconds: 20, usesSubjects: true, minQuestions: 5 }
};

const GAME_OFF_MESSAGE = "This game is switched off for now. Please try another game.";
const SUBJECT_OFF_MESSAGE = "This subject isn't available in this game. Choose another subject.";

function defaults() {
    const games = {};
    for (const key of GAME_KEYS) games[key] = { enabled: true, seconds: GAME_INFO[key].defaultSeconds, subjects: [] };
    return { games, millionaire: { ladder: millionaire.LADDER.slice(), prizeUnit: "naira" } };
}

function record(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function subjectNames(value) {
    if (!Array.isArray(value)) return [];
    const names = value.filter(name => typeof name === "string").map(name => name.trim()).filter(Boolean);
    return [...new Set(names)].sort((a, b) => a.localeCompare(b));
}

function isValidLadder(value) {
    return Array.isArray(value)
        && value.length === millionaire.TOTAL_STEPS
        && value.every((n, i) => Number.isInteger(n) && n > 0 && n <= 1000000000 && (i === 0 || n > value[i - 1]));
}

// Saved settings with anything missing or out of range replaced by the default.
function normalize(raw) {
    const settings = defaults();
    const saved = record(raw);
    const games = record(saved.games);
    for (const key of GAME_KEYS) {
        const game = record(games[key]);
        const info = GAME_INFO[key];
        const seconds = Number(game.seconds);
        settings.games[key] = {
            enabled: game.enabled !== false,
            seconds: Number.isInteger(seconds) && seconds >= info.minSeconds && seconds <= info.maxSeconds ? seconds : info.defaultSeconds,
            subjects: info.usesSubjects ? subjectNames(game.subjects) : []
        };
    }
    const mill = record(saved.millionaire);
    if (isValidLadder(mill.ladder)) settings.millionaire.ladder = mill.ladder.slice();
    if (mill.prizeUnit === "points") settings.millionaire.prizeUnit = "points";
    return settings;
}

// Checks what the admin typed: { settings } or { error } with a message for the first problem.
function validate(input) {
    const body = record(input);
    const games = record(body.games);
    for (const key of GAME_KEYS) {
        const info = GAME_INFO[key];
        const seconds = Number(record(games[key]).seconds);
        if (!Number.isInteger(seconds) || seconds < info.minSeconds || seconds > info.maxSeconds) {
            return { error: `${info.name}: time must be a whole number from ${info.minSeconds} to ${info.maxSeconds} seconds.` };
        }
    }
    const mill = record(body.millionaire);
    if (!isValidLadder(mill.ladder)) return { error: "GraceLight Millionaire: enter 15 prize amounts, each one bigger than the one before." };
    if (mill.prizeUnit !== "naira" && mill.prizeUnit !== "points") return { error: "Choose naira or points for the prizes." };
    return { settings: normalize(body) };
}

function publicSettings(settings) {
    const games = {};
    for (const key of GAME_KEYS) games[key] = { enabled: settings.games[key].enabled, seconds: settings.games[key].seconds };
    return { games, millionaire: settings.millionaire };
}

function subjectAllowed(config, subject) {
    return config.subjects.length === 0 || config.subjects.includes(subject);
}

// The error to send if a new game can't start (game off, or subject not allowed), or null.
function startProblem(config, subject) {
    if (!config.enabled) return { status: 403, message: GAME_OFF_MESSAGE };
    if (subject !== undefined && !subjectAllowed(config, subject)) return { status: 400, message: SUBJECT_OFF_MESSAGE };
    return null;
}

// Reads and saves the settings. Never throws on reading: falls back to the defaults.
// Keeps a copy for a few seconds so busy games don't read the database on every request.
function createGameSettingsStore({ GameSetting, cacheMs = 5000 } = {}) {
    let cached = null;
    let cachedAt = 0;
    return {
        async get(now = Date.now()) {
            if (cached && now - cachedAt < cacheMs) return cached;
            try {
                const doc = GameSetting ? await GameSetting.findOne({ key: KEY }).lean() : null;
                cached = normalize(doc ? doc.value : null);
            } catch (error) {
                console.log("Unable to load game settings:", error.message);
                cached = cached || defaults();
            }
            cachedAt = now;
            return cached;
        },
        async save(settings) {
            await GameSetting.findOneAndUpdate({ key: KEY }, { $set: { value: settings } }, { upsert: true, new: true });
            cached = settings;
            cachedAt = Date.now();
            return settings;
        },
        async game(key) {
            return (await this.get()).games[key];
        }
    };
}

module.exports = {
    GAME_KEYS,
    GAME_INFO,
    SAFE_STEPS,
    GAME_OFF_MESSAGE,
    defaults,
    normalize,
    validate,
    isValidLadder,
    publicSettings,
    subjectAllowed,
    startProblem,
    createGameSettingsStore
};
