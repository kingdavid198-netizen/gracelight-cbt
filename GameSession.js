const mongoose = require("mongoose");

// One play of an educational game. The server keeps the questions and answers here,
// so a correct option is never sent to the browser before the student answers.
const GameAnswerSchema = new mongoose.Schema({
    question: { type: mongoose.Schema.Types.ObjectId, ref: "Question" },
    step: Number,
    chosen: { type: String, default: "" }, // "" when time ran out
    correct: Boolean
}, { _id: false });

const GameSessionSchema = new mongoose.Schema({
    game: { type: String, default: "millionaire" },
    playerName: { type: String, required: true },
    playerKey: { type: String, required: true },
    signedIn: { type: Boolean, default: false },
    subject: { type: String, required: true },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
    step: { type: Number, default: 1 },               // the question being played now (counts from 1)
    status: { type: String, default: "playing" },     // playing, won, lost, walked (Millionaire); playing, finished (Beat the Clock)
    winnings: { type: Number, default: 0 },
    lifelinesUsed: { type: [String], default: [] },
    hiddenOptions: { type: [String], default: [] },   // from 50:50, for the current question
    questionStartedAt: { type: Date, default: Date.now },
    allowedSeconds: { type: Number, default: 30 },
    answers: { type: [GameAnswerSchema], default: [] },
    // Beat the Clock
    score: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    // Challenge a Friend
    challengeCode: { type: String, default: "" },
    isCreator: { type: Boolean, default: false },
    totalMs: { type: Number, default: 0 },          // time taken over all answers, to break ties
    waitingForNext: { type: Boolean, default: false },
    // Three Lives
    lives: { type: Number, default: 3 },
    // Daily Challenge: the day in Nigeria, "YYYY-MM-DD"
    dailyDate: { type: String, default: "" },
    finishedAt: Date,
    createdAt: { type: Date, default: Date.now }
});

GameSessionSchema.index({ game: 1, status: 1, finishedAt: -1 });
GameSessionSchema.index({ challengeCode: 1, status: 1 });
GameSessionSchema.index({ game: 1, dailyDate: 1, subject: 1, playerKey: 1 });
// Old games are removed automatically after 60 days.
GameSessionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 24 * 60 * 60 });

module.exports = mongoose.model("GameSession", GameSessionSchema);
