const mongoose = require("mongoose");

// One document (key "admin") holding a password set from the dashboard or a reset link.
// Only scrypt hashes are stored; the reset token is stored as a SHA-256 hash.
const AdminSettingSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    passwordHash: String,
    passwordVersion: { type: Number, default: 0 },
    resetTokenHash: String,
    resetTokenExpiresAt: Date,
    resetRequestedAt: Date
}, { timestamps: true });

module.exports = mongoose.model("AdminSetting", AdminSettingSchema);
