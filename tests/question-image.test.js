const test = require("node:test");
const assert = require("node:assert/strict");
const { safeQuestionImage } = require("../question-image");

test("accepts question images stored with the app or on Cloudinary", () => {
    assert.equal(safeQuestionImage("/images/questions/biology-digestive-villus.svg"), "/images/questions/biology-digestive-villus.svg");
    assert.equal(safeQuestionImage("  /images/questions/cell.PNG  "), "/images/questions/cell.PNG");
    assert.equal(
        safeQuestionImage("https://res.cloudinary.com/demo/image/upload/v1/questions/heart.jpg"),
        "https://res.cloudinary.com/demo/image/upload/v1/questions/heart.jpg"
    );
});

test("rejects anything else", () => {
    for (const value of [
        undefined,
        "",
        42,
        "/images/questions/../../server.js",
        "/images/questions/sub/dir.svg",
        "/images/other/photo.png",
        "/images/questions/script.js",
        "http://res.cloudinary.com/demo/image.jpg",
        "https://evil.example/image.png",
        "javascript:alert(1)",
        "/images/questions/a.svg\" onerror=\"alert(1)",
        "https://res.cloudinary.com/demo/" + "a".repeat(600)
    ]) {
        assert.equal(safeQuestionImage(value), "", String(value));
    }
});
