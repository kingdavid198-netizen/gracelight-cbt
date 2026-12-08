// Checks every row of a bulk question upload before anything is saved, so a file is either
// imported completely or not at all, with a clear list of the rows that need fixing.

const { safeQuestionImage } = require("./question-image");
const { cleanExplanation } = require("./question-explanation");

const REQUIRED_COLUMNS = ["subject", "topic", "question", "optionA", "optionB", "optionC", "optionD", "answer"];
const MAX_ROWS = 2000;
const MAX_REPORTED_ERRORS = 20;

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

    rows.forEach((row, index) => {
        const rowNumber = index + 2; // row 1 is the header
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
            subject: values.subject,
            topic: values.topic,
            question: values.question,
            optionA: values.optionA,
            optionB: values.optionB,
            optionC: values.optionC,
            optionD: values.optionD,
            answer,
            image,
            explanation: cleanExplanation(row.explanation)
        });
    });

    if (errors.length > MAX_REPORTED_ERRORS) {
        const extra = errors.length - MAX_REPORTED_ERRORS;
        errors.splice(MAX_REPORTED_ERRORS, errors.length, `…and ${extra} more row(s) with problems.`);
    }
    return { questions: errors.length ? [] : questions, errors };
}

module.exports = { validateQuestionRows, REQUIRED_COLUMNS, MAX_ROWS };
