const mongoose = require("mongoose");

function normalizeRegistrationNumber(value) {
    if (typeof value !== "string" && typeof value !== "number") return "";
    if (typeof value === "number" && !Number.isSafeInteger(value)) return "";
    return String(value).trim().toUpperCase().replace(/\s+/g, " ");
}

const StudentSchema = new mongoose.Schema({
    registrationNumber: {
        type: String,
        required: true,
        unique: true,
        set: normalizeRegistrationNumber
    },
    fullName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 200
    },
    class: {
        type: String,
        default: "",
        trim: true,
        maxlength: 100
    },
    accessCodeHash: {
        type: String,
        required: true,
        select: false
    },
    accessCodeUpdatedAt: {
        type: Date,
        required: true
    },
    active: {
        type: Boolean,
        default: true,
        index: true
    }
}, { timestamps: true });

module.exports = mongoose.model("Student", StudentSchema);
module.exports.normalizeRegistrationNumber = normalizeRegistrationNumber;
