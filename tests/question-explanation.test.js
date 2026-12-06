const test = require("node:test");
const assert = require("node:assert/strict");
const { cleanExplanation, fillMissingExplanations, MAX_EXPLANATION_LENGTH } = require("../question-explanation");
const markAttempt = require("../exam-marking");

test("explanations are trimmed text with a length limit", () => {
    assert.equal(cleanExplanation("  Friction opposes motion.  "), "Friction opposes motion.");
    assert.equal(cleanExplanation(undefined), "");
    assert.equal(cleanExplanation({ $ne: "" }), "");
    assert.equal(cleanExplanation(42), "42");
    assert.equal(cleanExplanation("x".repeat(MAX_EXPLANATION_LENGTH + 50)).length, MAX_EXPLANATION_LENGTH);
});

test("marking copies each question's explanation into the review", () => {
    const questions = [{ _id: "q1", question: "Q1", optionA: "a", optionB: "b", optionC: "c", optionD: "d", answer: "B", explanation: "Because b." }];
    const { review } = markAttempt(questions, new Map([["q1", ["B", "A", "C", "D"]]]), { q1: "A" });
    assert.equal(review[0].correctAnswer, "A");
    assert.equal(review[0].explanation, "Because b.");
});

test("older results get explanations from the question bank without overwriting saved ones", async () => {
    const calls = [];
    const Question = {
        find(filter) {
            calls.push(filter);
            const bank = [
                { subject: "Physics", topic: "Friction", question: "Old Q", explanation: "Bank explanation." },
                { subject: "Physics", topic: "Friction", question: "Saved Q", explanation: "Should not replace." }
            ];
            const rows = bank.filter(q => q.subject === filter.subject && q.topic === filter.topic && filter.question.$in.includes(q.question));
            return { select() { return this; }, lean: async () => rows };
        }
    };
    const results = [{
        subject: "Physics",
        topic: "Friction",
        answersReview: [
            { question: "Old Q" },
            { question: "Saved Q", explanation: "Saved at submission." },
            { question: "Unknown Q" }
        ]
    }, { subject: "Biology", topic: "Cells" }];

    await fillMissingExplanations(results, Question);
    assert.equal(results[0].answersReview[0].explanation, "Bank explanation.");
    assert.equal(results[0].answersReview[1].explanation, "Saved at submission.");
    assert.equal(results[0].answersReview[2].explanation, undefined);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].question.$in.sort(), ["Old Q", "Unknown Q"]);
});

test("no lookups happen when nothing is missing", async () => {
    const Question = { find() { throw new Error("should not query"); } };
    assert.deepEqual(await fillMissingExplanations([], Question), []);
    const results = [{ subject: "S", topic: "T", answersReview: [{ question: "Q", explanation: "E" }] }];
    assert.equal(await fillMissingExplanations(results, Question), results);
});
