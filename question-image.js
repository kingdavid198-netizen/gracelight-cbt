// Only allow question pictures stored with the app or on the school's Cloudinary account.
const LOCAL_IMAGE = /^\/images\/questions\/[A-Za-z0-9_-][A-Za-z0-9._-]*\.(svg|png|jpe?g|webp|gif)$/i;
const CLOUDINARY_IMAGE = /^https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_\-./%]+$/i;

function safeQuestionImage(value) {
    const text = typeof value === "string" ? value.trim() : "";
    if (!text || text.length > 500 || text.includes("..")) return "";
    if (LOCAL_IMAGE.test(text) || CLOUDINARY_IMAGE.test(text)) return text;
    return "";
}

module.exports = { safeQuestionImage };
