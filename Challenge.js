const mongoose = require("mongoose");

// A Challenge a Friend game: ten questions that everyone with the code plays in the same order.
const ChallengeSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true },
    subject: { type: String, required: true },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
    creatorName: { type: String, required: true },
    creatorKey: { type: String, required: true },
    ready: { type: Boolean, default: false },   // true once the creator has finished, so friends have a score to beat
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true }
});

// Challenges are removed automatically a week after they expire.
ChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

module.exports = mongoose.model("Challenge", ChallengeSchema);
