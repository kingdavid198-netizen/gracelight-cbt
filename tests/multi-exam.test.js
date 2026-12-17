const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeSections } = require("../multi-exam");

test("one subject stays a normal exam", () => {
    assert.deepEqual(normalizeSections([{ subject: "Biology", topic: "Cells" }]), { sections: null, subject: "Biology", topic: "Cells" });
});

test("several subjects need English, which is placed first", () => {
    const result = normalizeSections([
        { subject: "Biology", topic: "Cells" },
        { subject: "English", topic: "Wounds to Wings 1" },
        { subject: "Chemistry", topic: "Energy Changes" }
    ]);
    assert.deepEqual(result.sections.map(section => section.subject), ["English", "Biology", "Chemistry"]);
    assert.equal(result.subject, "English + Biology + Chemistry");
    assert.equal(result.topic, "Wounds to Wings 1 + Cells + Energy Changes");

    assert.match(normalizeSections([{ subject: "Biology", topic: "Cells" }, { subject: "Physics", topic: "Friction" }]).error, /English is compulsory/);
});

test("limits: 1 to 4 subjects, each once, each with a topic", () => {
    const five = ["English", "Biology", "Chemistry", "Physics", "Economics"].map(subject => ({ subject, topic: "T" }));
    assert.match(normalizeSections(five).error, /between 1 and 4/);
    assert.match(normalizeSections([]).error, /between 1 and 4/);
    assert.match(normalizeSections([{ subject: "English", topic: "A" }, { subject: "english", topic: "B" }]).error, /more than once/);
    assert.match(normalizeSections([{ subject: "English", topic: "" }, { subject: "Biology", topic: "Cells" }]).error, /needs a subject and a topic/);
    assert.match(normalizeSections([{ subject: "English", topic: "A", extra: 1 }]).error, /needs a subject and a topic/);
    assert.match(normalizeSections("English").error, /between 1 and 4/);
});

const { splitAttemptSections } = require("../multi-exam");
const markAttempt = require("../exam-marking");

test("a multi-subject attempt splits back into its subjects and each is marked on its own", () => {
    const question = (id, answer) => ({ _id: id, question: `Q${id}`, options: { A: "a", B: "b", C: "c", D: "d" }, answer });
    const bank = { e1: question("e1", "A"), e2: question("e2", "B"), b1: question("b1", "C"), c1: question("c1", "D"), c2: question("c2", "A") };
    const attempt = {
        subject: "English + Biology + Chemistry",
        topic: "Comprehension + Cells + Energy Changes",
        questionIds: ["e1", "e2", "b1", "c1", "c2"],
        sections: [
            { subject: "English", topic: "Comprehension", questionCount: 2 },
            { subject: "Biology", topic: "Cells", questionCount: 1 },
            { subject: "Chemistry", topic: "Energy Changes", questionCount: 2 }
        ]
    };
    const answers = { e1: "A", e2: "C", b1: "C", c1: "D", c2: "A" };

    const parts = splitAttemptSections(attempt);
    assert.deepEqual(parts.map(part => [part.subject, part.questionIds]), [
        ["English", ["e1", "e2"]],
        ["Biology", ["b1"]],
        ["Chemistry", ["c1", "c2"]]
    ]);
    assert.deepEqual(parts.map(part => [part.sectionIndex, part.sectionCount]), [[0, 3], [1, 3], [2, 3]]);

    const scores = parts.map(part => markAttempt(part.questionIds.map(id => bank[id]), new Map(), answers).score);
    assert.deepEqual(scores, [1, 1, 2]);
});

test("a one-subject attempt is a single section", () => {
    const parts = splitAttemptSections({ subject: "Physics", topic: "Friction", questionIds: ["p1", "p2"] });
    assert.equal(parts.length, 1);
    assert.deepEqual(parts[0].questionIds, ["p1", "p2"]);
    assert.equal(parts[0].subject, "Physics");
});
