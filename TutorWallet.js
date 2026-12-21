const mongoose = require("mongoose");

// Each student's AI tutor credits.
const TutorWalletSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, unique: true },
    balance: { type: Number, default: 0, min: 0 }
}, { timestamps: true });

module.exports = mongoose.model("TutorWallet", TutorWalletSchema);
