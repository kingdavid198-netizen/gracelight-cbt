const mongoose = require("mongoose");

// Tutor credit PINs the admin generates and sells (for example by bank transfer or cash).
const TutorPinSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true },
    credits: { type: Number, required: true, min: 1 },
    batch: { type: String, required: true, index: true },
    label: { type: String, default: "" },
    usedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Student", default: null },
    usedByName: { type: String, default: "" },
    usedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("TutorPin", TutorPinSchema);
