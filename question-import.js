// Checks every row of a bulk question upload before anything is saved, so a file is either
// imported completely or not at all, with a clear list of the rows that need fixing.

const { safeQuestionImage } = require("./question-image");
const { cleanExplanation } = require("./question-explanation");

const REQUIRED_COLUMNS = ["subject", "topic", "question", "optionA", "optionB", "optionC", "optionD", "answer"];

// One question file works for both GraceLight apps: column names are matched without caring
// about capitals, spaces or underscores, and the Learning Centre names are accepted too.
const COLUMN_ALIASES = {
    subject: "subject",
    topic: "topic",
    question: "question",
    questiontext: "question",
    optiona: "optionA",
    optionb: "optionB",
    optionc: "optionC",
    optiond: "optionD",
    answer: "answer",
    correctanswer: "answer",
    correctoption: "answer",
    image: "image",
    imageurl: "image",
    explanation: "explanation",
    difficulty: "difficulty",
    level: "difficulty"
};

// The subject list in this app is fixed, so common alternative names are mapped onto it.
const SUBJECT_ALIASES = {
    "use of english": "English",
    "english language": "English",
    english: "English",
    maths: "Mathematics",
    math: "Mathematics",
    "general mathematics": "Mathematics",
    mathematics: "Mathematics",
    accounting: "Account",
    accounts: "Account",
    "financial accounting": "Account",
    "principles of accounts": "Account",
    account: "Account",
    "christian religious studies": "CRS",
    "christian religious knowledge": "CRS",
    crk: "CRS",
    crs: "CRS",
    "literature in english": "Literature",
    "literature-in-english": "Literature",
    literature: "Literature"
};

function normalizeRow(row) {
    const normalized = {};
    for (const [key, value] of Object.entries(row || {})) {
        const canonical = COLUMN_ALIASES[String(key).toLowerCase().replace(/[^a-z0-9]/g, "")];
        if (canonical && normalized[canonical] === undefined) normalized[canonical] = value;
    }
    return normalized;
}

function canonicalSubject(subject) {
    return SUBJECT_ALIASES[subject.toLowerCase().replace(/\s+/g, " ")] || subject;
}
const MAX_ROWS = 2000;
const MAX_REPORTED_ERRORS = 20;

// Difficulty is optional; anything other than easy, medium or hard (or E, M, H) is left blank.
function normalizeDifficulty(value) {
    const text = cellText(value).toLowerCase();
    if (text === "easy" || text === "e") return "Easy";
    if (text === "medium" || text === "m") return "Medium";
    if (text === "hard" || text === "h" || text === "difficult") return "Hard";
    return "";
}

function cellText(value) {
    if (value === null || value === undefined) return "";
    return String(value).trim();
}

/**
 * rows: objects from XLSX sheet_to_json (header row = column names).
 * Returns { questions, errors }: questions are ready to save; errors are messages with spreadsheet row numbers.
 */
function validateQuestionRows(rows) {
    const errors = [];
    const questions = [];

    if (!Array.isArray(rows) || rows.length === 0) {
        return { questions, errors: ["The file has no question rows. Check that the first row holds the column names."] };
    }
    if (rows.length > MAX_ROWS) {
        return { questions, errors: [`The file has ${rows.length} rows. Upload at most ${MAX_ROWS} questions at a time.`] };
    }

    rows.forEach((rawRow, index) => {
        const rowNumber = index + 2; // row 1 is the header
        const row = normalizeRow(rawRow);
        const values = {};
        for (const column of REQUIRED_COLUMNS) values[column] = cellText(row[column]);

        const missing = REQUIRED_COLUMNS.filter(column => !values[column]);
        if (missing.length) {
            errors.push(`Row ${rowNumber}: missing ${missing.join(", ")}.`);
            return;
        }

        const answer = values.answer.toUpperCase();
        if (!["A", "B", "C", "D"].includes(answer)) {
            errors.push(`Row ${rowNumber}: answer must be A, B, C or D (found "${values.answer}").`);
            return;
        }

        const rawImage = cellText(row.image);
        const image = safeQuestionImage(rawImage);
        if (rawImage && !image) {
            errors.push(`Row ${rowNumber}: image link is not allowed ("${rawImage}"). Use /images/questions/... or a Cloudinary link.`);
            return;
        }

        questions.push({
            subject: canonicalSubject(values.subject),
            topic: values.topic,
            question: values.question,
            optionA: values.optionA,
            optionB: values.optionB,
            optionC: values.optionC,
            optionD: values.optionD,
            answer,
            image,
            explanation: cleanExplanation(row.explanation),
            difficulty: normalizeDifficulty(row.difficulty)
        });
    });

    if (errors.length > MAX_REPORTED_ERRORS) {
        const extra = errors.length - MAX_REPORTED_ERRORS;
        errors.splice(MAX_REPORTED_ERRORS, errors.length, `…and ${extra} more row(s) with problems.`);
    }
    return { questions: errors.length ? [] : questions, errors };
}

// The same question (same subject, wording and options) is never stored twice. When a file is
// uploaded again, questions already in the bank only get their difficulty and explanation filled in.
function questionKey(question) {
    const clean = value => String(value == null ? "" : value).trim().toLowerCase().replace(/\s+/g, " ");
    const options = [question.optionA, question.optionB, question.optionC, question.optionD].map(clean).sort();
    return [clean(question.subject), clean(question.question), ...options].join("\u0000");
}

/**
 * questions: validated rows from the file. existing: questions already saved ({ _id, subject, question, options }).
 * Returns { fresh, updates, unchanged }: fresh rows to insert, bulkWrite updates, and a count of rows with nothing new.
 */
function splitNewAndExisting(questions, existing) {
    const existingIds = new Map();
    for (const question of existing || []) existingIds.set(questionKey(question), question._id);
    const fresh = [];
    const updates = [];
    const seen = new Set();
    let unchanged = 0;
    for (const question of questions) {
        const key = questionKey(question);
        const existingId = existingIds.get(key);
        if (existingId) {
            const changes = {};
            if (question.difficulty) changes.difficulty = question.difficulty;
            if (question.explanation) changes.explanation = question.explanation;
            if (Object.keys(changes).length) {
                updates.push({ updateOne: { filter: { _id: existingId }, update: { $set: changes } } });
            } else {
                unchanged++;
            }
        } else if (seen.has(key)) {
            unchanged++;
        } else {
            seen.add(key);
            fresh.push(question);
        }
    }
    return { fresh, updates, unchanged };
}

module.exports = { validateQuestionRows, canonicalSubject, normalizeDifficulty, splitNewAndExisting, REQUIRED_COLUMNS, MAX_ROWS };
