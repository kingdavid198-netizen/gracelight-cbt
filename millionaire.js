// Rules for the GraceLight Millionaire game. Pure functions, so they can be tested without a database.

// Prize after answering each step correctly (step 1 is the first question). The money is pretend.
const LADDER = [
    5000, 10000, 20000, 30000, 50000,          // steps 1-5: easy
    75000, 100000, 150000, 250000, 500000,      // steps 6-10: medium
    750000, 1000000, 2000000, 3000000, 5000000  // steps 11-15: hard
];
const TOTAL_STEPS = LADDER.length;
const SAFE_STEPS = [5, 10]; // reaching these amounts is guaranteed
const QUESTION_SECONDS = 30;
const EXTRA_SECONDS = 30;
const ANSWER_GRACE_SECONDS = 5; // allowance for slow connections
const LIFELINES = ["fifty", "swap", "time"];
const OPTIONS = ["A", "B", "C", "D"];

function levelForStep(step) {
    if (step <= 5) return "Easy";
    if (step <= 10) return "Medium";
    return "Hard";
}

// Prize already won after `correctCount` correct answers (0 before the first question).
// `ladder` is the admin's prize ladder (game-settings.js); the usual one if not given.
function prizeFor(correctCount, ladder = LADDER) {
    return correctCount > 0 ? ladder[Math.min(correctCount, TOTAL_STEPS) - 1] : 0;
}

// What a player takes home after missing the question at `step`: the last safe amount passed.
function prizeAfterWrong(step, ladder = LADDER) {
    const passed = SAFE_STEPS.filter(safe => safe < step);
    return passed.length ? prizeFor(passed[passed.length - 1], ladder) : 0;
}

function shuffle(items, random = Math.random) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

/**
 * Pick one question per step. `questions` are { _id, difficulty } for one subject.
 * Each step prefers questions marked with its level, then unmarked ones, then the nearest other level,
 * so the game still works for subjects whose questions were uploaded without a Difficulty column.
 * Returns an array of TOTAL_STEPS ids, or null when the subject has too few questions.
 */
function pickQuestions(questions, random = Math.random) {
    if (!Array.isArray(questions) || questions.length < TOTAL_STEPS) return null;
    const pools = { Easy: [], Medium: [], Hard: [], "": [] };
    for (const question of shuffle(questions, random)) {
        const level = pools[question.difficulty] ? question.difficulty : "";
        pools[level].push(String(question._id));
    }
    const fallback = {
        Easy: ["Easy", "", "Medium", "Hard"],
        Medium: ["Medium", "", "Easy", "Hard"],
        Hard: ["Hard", "", "Medium", "Easy"]
    };
    const picked = [];
    for (let step = 1; step <= TOTAL_STEPS; step++) {
        const order = fallback[levelForStep(step)];
        const pool = order.map(level => pools[level]).find(list => list.length);
        picked.push(pool.shift());
    }
    return picked;
}

/**
 * A replacement for the Swap lifeline: same level if possible, never a question already used.
 */
function pickSwap(questions, usedIds, step, random = Math.random) {
    const used = new Set((usedIds || []).map(String));
    const unused = (questions || []).filter(question => !used.has(String(question._id)));
    if (!unused.length) return null;
    const level = levelForStep(step);
    const order = level === "Easy" ? ["Easy", "", "Medium", "Hard"]
        : level === "Medium" ? ["Medium", "", "Easy", "Hard"]
            : ["Hard", "", "Medium", "Easy"];
    for (const wanted of order) {
        const matches = unused.filter(question => (question.difficulty || "") === wanted);
        if (matches.length) return String(matches[Math.floor(random() * matches.length)]._id);
    }
    return null;
}

// The 50:50 lifeline: two wrong options to hide.
function fiftyFifty(answer, random = Math.random) {
    const wrong = OPTIONS.filter(option => option !== answer);
    return shuffle(wrong, random).slice(0, 2).sort();
}

// Whether an answer arrived in time: the timer, plus any extra time, plus a small allowance.
function answeredInTime(startedAtMs, allowedSeconds, nowMs) {
    return nowMs - startedAtMs <= (allowedSeconds + ANSWER_GRACE_SECONDS) * 1000;
}

function formatNaira(amount) {
    return `₦${Number(amount || 0).toLocaleString("en-NG")}`;
}

module.exports = {
    LADDER,
    TOTAL_STEPS,
    SAFE_STEPS,
    QUESTION_SECONDS,
    EXTRA_SECONDS,
    LIFELINES,
    OPTIONS,
    levelForStep,
    prizeFor,
    prizeAfterWrong,
    pickQuestions,
    pickSwap,
    fiftyFifty,
    answeredInTime,
    formatNaira,
    shuffle
};
