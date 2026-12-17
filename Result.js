const mongoose = require("mongoose");

const ResultSchema = new mongoose.Schema({
    studentKey: {
        type: String,
        required: true,
        index: true,
        trim: true,
        lowercase: true
    },
    candidateName: String,
    photoId: String,
    subject: String,
    topic: String,
    score: Number,
    totalQuestions: Number,
    percentage: Number,
    remark: String,
    date: String,
    createdAt: {
        type: Date,
        default: Date.now
    },
    // Multi-subject exams create one result per subject, all with the same attemptId,
    // so the combined total can be shown. Absent on older results.
    attemptId: { type: String, index: true, sparse: true },
    sectionIndex: Number,
    sectionCount: Number,
    // Optional per-question review detail; absent on older result documents.
    answersReview: {
        type: [{
            questionNumber: Number,
            question: String,
            image: String,
            options: {
                A: String,
                B: String,
                C: String,
                D: String
            },
            selected: String,
            correctAnswer: String,
            isCorrect: Boolean,
            explanation: String
        }],
        default: undefined
    }
});

module.exports = mongoose.model("Result", ResultSchema);
