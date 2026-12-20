// Rules for the Daily Challenge game. Pure functions, so they can be tested without a database.

const QUESTION_COUNT = 5;
const QUESTION_SECONDS = 20;
const ANSWER_GRACE_SECONDS = 2;
const OPTIONS = ["A", "B", "C", "D"];
const LAGOS_OFFSET_MS = 60 * 60 * 1000; // Nigeria is UTC+1 all year

// Today's date in Nigeria, as "YYYY-MM-DD". A new challenge starts at midnight Nigerian time.
function todayInNigeria(nowMs = Date.now()) {
    return new Date(nowMs + LAGOS_OFFSET_MS).toISOString().slice(0, 10);
}

function previousDay(date) {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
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
 * Five questions for the day: 2 easy, 2 medium and 1 hard where difficulty is known, topped up from the rest,
 * in order from easy to hard. Avoids questions used in recent days when there are enough others.
 * Returns ids, or null if the subject has fewer than five questions.
 */
function pickDailyQuestions(questions, recentIds = [], random = Math.random) {
    if (!Array.isArray(questions) || questions.length < QUESTION_COUNT) return null;
    const recent = new Set(recentIds.map(String));
    const fresh = questions.filter(q => !recent.has(String(q._id)));
    const pool = fresh.length >= QUESTION_COUNT ? fresh : questions;
    const byLevel = { Easy: [], Medium: [], Hard: [], "": [] };
    for (const question of shuffle(pool, random)) (byLevel[question.difficulty] || byLevel[""]).push(String(question._id));
    const easy = byLevel.Easy.splice(0, 2);
    const medium = byLevel.Medium.splice(0, 2);
    const hard = byLevel.Hard.splice(0, 1);
    const spare = shuffle([...byLevel[""], ...byLevel.Easy, ...byLevel.Medium, ...byLevel.Hard], random);
    const middle = spare.slice(0, QUESTION_COUNT - easy.length - medium.length - hard.length);
    return [...easy, ...medium, ...middle, ...hard];
}

// `seconds` is the time per question the game started with (admin setting, usually 20).
function answeredInTime(startedAtMs, nowMs, seconds = QUESTION_SECONDS) {
    return nowMs - startedAtMs <= (seconds + ANSWER_GRACE_SECONDS) * 1000;
}

function answerTimeMs(startedAtMs, nowMs, seconds = QUESTION_SECONDS) {
    return Math.min(Math.max(0, nowMs - startedAtMs), seconds * 1000);
}

/**
 * Days in a row with a finished daily challenge, counting back from today
 * (or from yesterday, if today's hasn't been played yet).
 */
function streakFrom(playedDates, today) {
    const played = new Set(playedDates);
    let day = played.has(today) ? today : previousDay(today);
    let streak = 0;
    while (played.has(day)) {
        streak++;
        day = previousDay(day);
    }
    return streak;
}

function rankPlays(plays) {
    return plays.slice().sort((a, b) => (b.score - a.score) || (a.totalMs - b.totalMs));
}

module.exports = {
    QUESTION_COUNT,
    QUESTION_SECONDS,
    OPTIONS,
    todayInNigeria,
    previousDay,
    pickDailyQuestions,
    answeredInTime,
    answerTimeMs,
    streakFrom,
    rankPlays
};
