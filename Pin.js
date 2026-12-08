const mongoose = require("mongoose");

const PinSchema = new mongoose.Schema({
    pin: String,
    used: {
        type: Boolean,
        default: false
    },
    // Exam pass issued when the PIN is used (see exam-pass.js); only a hash of the token is stored.
    passHash: String,
    passExpiresAt: Date,
    // The one exam attempt started with this PIN.
    attemptId: String
});

PinSchema.index({ passHash: 1 }, { sparse: true });

module.exports = mongoose.model("Pin", PinSchema);
