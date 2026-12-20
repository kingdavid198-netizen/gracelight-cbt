// Rules for the Beat the Clock game. Pure functions, so they can be tested without a database.

const ROUND_SECONDS = 60;
const ANSWER_GRACE_SECONDS = 2;   // allowance for slow connections
const BASE_POINTS = 10;
const STREAK_STEP = 3;            // every 3 correct in a row raises the multiplier
const MAX_MULTIPLIER = 4;
const MAX_QUESTIONS = 80;         // more than anyone can answer in 60 seconds
const MIN_QUESTIONS = 10;
const OPTIONS = ["A", "B", "C", "D"];

// Multiplier earned by the next correct answer, given the current run of correct answers.
function multiplierFor(streak) {
    return Math.min(MAX_MULTIPLIER, 1 + Math.floor(Math.max(0, streak) / STREAK_STEP));
}

function pointsFor(streak) {
    return BASE_POINTS * multiplierFor(streak);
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
 * Question order for a round: easy first, then unmarked, medium and hard, shuffled within each group,
 * so the questions get harder the further a student gets. Returns ids, or null if there are too few.
 */
function orderQuestions(questions, random = Math.random) {
    if (!Array.isArray(questions) || questions.length < MIN_QUESTIONS) return null;
    const rank = { Easy: 0, "": 1, Medium: 2, Hard: 3 };
    const groups = [[], [], [], []];
    for (const question of shuffle(questions, random)) {
        const level = rank[question.difficulty] === undefined ? 1 : rank[question.difficulty];
        groups[level].push(String(question._id));
    }
    return groups.flat().slice(0, MAX_QUESTIONS);
}

// `roundSeconds` is the round length the game started with (admin setting, usually 60).
function timeLeftMs(startedAtMs, nowMs, roundSeconds = ROUND_SECONDS) {
    return Math.max(0, roundSeconds * 1000 - (nowMs - startedAtMs));
}

function answeredInTime(startedAtMs, nowMs, roundSeconds = ROUND_SECONDS) {
    return nowMs - startedAtMs <= (roundSeconds + ANSWER_GRACE_SECONDS) * 1000;
}

/**
 * Apply one answer to the running totals. Returns the new { score, streak, bestStreak, points }.
 */
function applyAnswer({ score, streak, bestStreak }, correct) {
    if (!correct) return { score, streak: 0, bestStreak, points: 0 };
    const points = pointsFor(streak);
    const nextStreak = streak + 1;
    return { score: score + points, streak: nextStreak, bestStreak: Math.max(bestStreak, nextStreak), points };
}

module.exports = {
    ROUND_SECONDS,
    BASE_POINTS,
    STREAK_STEP,
    MAX_MULTIPLIER,
    MIN_QUESTIONS,
    OPTIONS,
    multiplierFor,
    pointsFor,
    orderQuestions,
    timeLeftMs,
    answeredInTime,
    applyAnswer
};
