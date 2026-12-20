// Rules for the Three Lives game. Pure functions, so they can be tested without a database.

const START_LIVES = 3;
const MAX_LIVES = 3;
const QUESTION_SECONDS = 20;
const ANSWER_GRACE_SECONDS = 2;
const LIFE_BONUS_EVERY = 10;   // every 10 correct answers earns back a lost life
const MIN_QUESTIONS = 15;
const MAX_QUESTIONS = 200;
const OPTIONS = ["A", "B", "C", "D"];

function shuffle(items, random = Math.random) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// Easy first, then unmarked, medium and hard, shuffled within each group.
function orderQuestions(questions, random = Math.random) {
    if (!Array.isArray(questions) || questions.length < MIN_QUESTIONS) return null;
    const rank = { Easy: 0, "": 1, Medium: 2, Hard: 3 };
    const groups = [[], [], [], []];
    for (const question of shuffle(questions, random)) {
        groups[rank[question.difficulty] ?? 1].push(String(question._id));
    }
    return groups.flat().slice(0, MAX_QUESTIONS);
}

// `seconds` is the time per question the game started with (admin setting, usually 20).
function answeredInTime(startedAtMs, nowMs, seconds = QUESTION_SECONDS) {
    return nowMs - startedAtMs <= (seconds + ANSWER_GRACE_SECONDS) * 1000;
}

/**
 * Apply one answer. Returns the new { score, lives, bonusLife }.
 * A wrong answer loses a life; every LIFE_BONUS_EVERY correct answers gives one back (up to MAX_LIVES).
 */
function applyAnswer({ score, lives }, correct) {
    if (!correct) return { score, lives: Math.max(0, lives - 1), bonusLife: false };
    const nextScore = score + 1;
    const bonusLife = nextScore % LIFE_BONUS_EVERY === 0 && lives < MAX_LIVES;
    return { score: nextScore, lives: bonusLife ? lives + 1 : lives, bonusLife };
}

module.exports = {
    START_LIVES,
    MAX_LIVES,
    QUESTION_SECONDS,
    LIFE_BONUS_EVERY,
    MIN_QUESTIONS,
    OPTIONS,
    orderQuestions,
    answeredInTime,
    applyAnswer
};
