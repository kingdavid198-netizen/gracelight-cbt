const mongoose = require("mongoose");

const ExamAttemptSchema = new mongoose.Schema({
    attemptId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    studentKey: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    candidateName: {
        type: String,
        required: true,
        trim: true
    },
    photoId: String,
    subject: {
        type: String,
        required: true,
        trim: true
    },
    topic: {
        type: String,
        required: true,
        trim: true
    },
    questionIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Question",
        required: true
    }],
    optionOrder: [{
        questionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Question",
            required: true
        },
        order: {
            type: [String],
            required: true
        }
    }],
    answers: {
        type: mongoose.Schema.Types.Mixed,
        default: () => ({})
    },
    startedAt: {
        type: Date,
        required: true
    },
    endsAt: {
        type: Date,
        required: true
    },
    status: {
        type: String,
        enum: ["active", "submitted", "expired"],
        default: "active",
        required: true
    },
    submittedAt: Date,
    // The PIN whose exam pass started this attempt.
    pinId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Pin"
    },
    resultId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Result"
    },
    // Last time the candidate's exam page checked in (every 20 seconds while it is open).
    lastSeenAt: Date,
    // Multi-subject exam (JAMB style): the subjects in order. questionIds holds each
    // section's questions one after another, questionCount long each. Absent for one subject.
    sections: {
        type: [{
            _id: false,
            subject: String,
            topic: String,
            questionCount: Number
        }],
        default: undefined
    }
}, { timestamps: true });

ExamAttemptSchema.index(
    { studentKey: 1, subject: 1, topic: 1 },
    { unique: true, partialFilterExpression: { status: "active" } }
);

module.exports = mongoose.model("ExamAttempt", ExamAttemptSchema);
