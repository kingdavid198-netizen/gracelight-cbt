const test = require("node:test");
const assert = require("node:assert/strict");
const { validateQuestionRows } = require("../question-import");

const good = (overrides = {}) => ({
    subject: "Physics", topic: "Friction", question: "What opposes motion?",
    optionA: "Friction", optionB: "Mass", optionC: "Speed", optionD: "Time",
    answer: "A", ...overrides
});

test("valid rows are cleaned and ready to save", () => {
    const { questions, errors } = validateQuestionRows([
        good({ answer: " b ", optionA: 5, image: "/images/questions/physics-friction-pulley.svg", explanation: "Because." })
    ]);
    assert.deepEqual(errors, []);
    assert.equal(questions.length, 1);
    assert.equal(questions[0].answer, "B");
    assert.equal(questions[0].optionA, "5");
    assert.equal(questions[0].image, "/images/questions/physics-friction-pulley.svg");
    assert.equal(questions[0].explanation, "Because.");
});

test("one bad row means nothing is saved, and the row number is reported", () => {
    const { questions, errors } = validateQuestionRows([good(), good({ answer: "E" }), good({ optionC: "" })]);
    assert.deepEqual(questions, []);
    assert.equal(errors.length, 2);
    assert.match(errors[0], /^Row 3: answer must be A, B, C or D/);
    assert.match(errors[1], /^Row 4: missing optionC/);
});

test("disallowed image links are reported instead of silently dropped", () => {
    const { errors } = validateQuestionRows([good({ image: "http://example.com/x.png" })]);
    assert.match(errors[0], /^Row 2: image link is not allowed/);
});

test("empty files and very long error lists are handled", () => {
    assert.match(validateQuestionRows([]).errors[0], /no question rows/);
    const many = Array.from({ length: 30 }, () => good({ answer: "" }));
    const { errors } = validateQuestionRows(many);
    assert.equal(errors.length, 21);
    assert.match(errors[20], /and 10 more row/);
});
