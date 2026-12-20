const mongoose = require("mongoose");

// Small key/value settings. Key "games" holds the Play Games settings from the admin (see game-settings.js).
const GameSettingSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    value: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true, minimize: false });

module.exports = mongoose.model("GameSetting", GameSettingSchema);
