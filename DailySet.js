const mongoose = require("mongoose");

// The five Daily Challenge questions for one subject on one day, so every student gets the same set.
const DailySetSchema = new mongoose.Schema({
    date: { type: String, required: true },      // "YYYY-MM-DD" in Nigeria
    subject: { type: String, required: true },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
    createdAt: { type: Date, default: Date.now }
});

DailySetSchema.index({ date: 1, subject: 1 }, { unique: true });
// Old daily sets are removed automatically after 60 days.
DailySetSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 24 * 60 * 60 });

module.exports = mongoose.model("DailySet", DailySetSchema);
