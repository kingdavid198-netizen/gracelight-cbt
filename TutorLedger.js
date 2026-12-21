const mongoose = require("mongoose");

// Every change to a student's tutor credits: free, pin, paystack, admin (added) and use (spent).
const TutorLedgerSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    change: { type: Number, required: true },
    kind: { type: String, enum: ["free", "pin", "paystack", "admin", "use"], required: true },
    ref: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now }
});

TutorLedgerSchema.index({ student: 1, kind: 1, createdAt: -1 });
TutorLedgerSchema.index({ kind: 1, createdAt: -1 });

module.exports = mongoose.model("TutorLedger", TutorLedgerSchema);
