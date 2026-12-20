// Rules for the Challenge a Friend game. Pure functions, so they can be tested without a database.

const QUESTION_COUNT = 10;
const QUESTION_SECONDS = 20;
const ANSWER_GRACE_SECONDS = 2;
const CHALLENGE_DAYS = 7;
const OPTIONS = ["A", "B", "C", "D"];
// No 0/O or 1/I/L, so codes are easy to read out and type.
const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

function makeCode(random = Math.random) {
    let code = "";
    for (let i = 0; i < CODE_LENGTH; i++) code += CODE_LETTERS[Math.floor(random() * CODE_LETTERS.length)];
    return code;
}

function normalizeCode(value) {
    const code = String(value == null ? "" : value).toUpperCase().replace(/[^A-Z0-9]/g, "");
    return code.length === CODE_LENGTH && [...code].every(ch => CODE_LETTERS.includes(ch)) ? code : "";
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
 * Ten questions, easy to hard where difficulty is known (3 easy, 4 medium, 3 hard), topped up
 * from whatever else the subject has. Returns ids, or null if the subject has fewer than ten.
 */
function pickChallengeQuestions(questions, random = Math.random) {
    if (!Array.isArray(questions) || questions.length < QUESTION_COUNT) return null;
    const pools = { Easy: [], Medium: [], Hard: [], "": [] };
    for (const question of shuffle(questions, random)) {
        (pools[question.difficulty] || pools[""]).push(String(question._id));
    }
    const want = { Easy: 3, Medium: 4, Hard: 3 };
    const chosen = { Easy: [], Medium: [], Hard: [] };
    for (const level of ["Easy", "Medium", "Hard"]) chosen[level] = pools[level].splice(0, want[level]);
    const spare = shuffle([...pools[""], ...pools.Easy, ...pools.Medium, ...pools.Hard], random);
    const picked = [...chosen.Easy, ...chosen.Medium, ...chosen.Hard];
    // Unmarked or extra questions go in the middle, between the easy and hard ones.
    const middle = spare.slice(0, QUESTION_COUNT - picked.length);
    return [...chosen.Easy, ...chosen.Medium, ...middle, ...chosen.Hard];
}

// Milliseconds counted for one answer: the time taken, capped at the question's time limit.
function answerTimeMs(startedAtMs, nowMs, seconds = QUESTION_SECONDS) {
    return Math.min(Math.max(0, nowMs - startedAtMs), seconds * 1000);
}

// `seconds` is the time per question the game started with (admin setting, usually 20).
function answeredInTime(startedAtMs, nowMs, seconds = QUESTION_SECONDS) {
    return nowMs - startedAtMs <= (seconds + ANSWER_GRACE_SECONDS) * 1000;
}

// Higher score first; for equal scores, the quicker player first.
function rankPlays(plays) {
    return plays.slice().sort((a, b) => (b.score - a.score) || (a.totalMs - b.totalMs));
}

module.exports = {
    QUESTION_COUNT,
    QUESTION_SECONDS,
    CHALLENGE_DAYS,
    OPTIONS,
    CODE_LENGTH,
    makeCode,
    normalizeCode,
    pickChallengeQuestions,
    answerTimeMs,
    answeredInTime,
    rankPlays
};
