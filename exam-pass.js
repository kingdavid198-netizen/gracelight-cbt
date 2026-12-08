// Server-side "exam pass": proof that this browser used a valid exam PIN.
//
// When a PIN is accepted, the server stores a hash of a random token on the PIN record and gives the
// browser the token in an HttpOnly cookie. Starting an exam requires that cookie, and each PIN can be
// used for exactly one exam (one subject and topic). An exam in progress can only be reopened with the
// same pass, or by the same signed-in student, so nobody can take over another student's exam by name.

const crypto = require("node:crypto");
const { getCookie } = require("./admin-auth");

const EXAM_PASS_COOKIE = "exam_pass";
const EXAM_PASS_TTL_MS = 12 * 60 * 60 * 1000;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function hashPassToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

function createPassToken(nowMs = Date.now()) {
    const token = crypto.randomBytes(32).toString("base64url");
    return { token, passHash: hashPassToken(token), passExpiresAt: new Date(nowMs + EXAM_PASS_TTL_MS) };
}

function passCookieHeader(token, secure) {
    return [
        `${EXAM_PASS_COOKIE}=${token}`,
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
        `Max-Age=${Math.floor(EXAM_PASS_TTL_MS / 1000)}`,
        ...(secure ? ["Secure"] : [])
    ].join("; ");
}

/** The PIN record behind this browser's exam pass, or null when there is no valid, unexpired pass. */
async function loadExamPass(req, Pin, nowMs = Date.now()) {
    const token = getCookie(req, EXAM_PASS_COOKIE);
    if (typeof token !== "string" || !TOKEN_PATTERN.test(token)) return null;
    return Pin.findOne({
        passHash: hashPassToken(token),
        used: true,
        passExpiresAt: { $gt: new Date(nowMs) }
    });
}

function sameExam(attempt, { studentKey, subject, topic }) {
    return Boolean(attempt) &&
        attempt.studentKey === studentKey &&
        attempt.subject === subject &&
        attempt.topic === topic;
}

/**
 * Decide what /attempt/start should do for a request that has a valid pass.
 *  - { action: "resume", attempt }   reopen this attempt (active or already finished)
 *  - { action: "create" }            start a new attempt and link it to the pass
 *  - { action: "reject", status, message }
 *
 * linkedAttempt: the attempt already started with this pass (if any).
 * activeAttempt: an active attempt for the same student, subject and topic (if any).
 * signedInKey:   the signed-in student's key, or null.
 */
function decideAttemptStart({ pin, linkedAttempt, activeAttempt, request, signedInKey }) {
    if (pin.attemptId) {
        if (sameExam(linkedAttempt, request)) return { action: "resume", attempt: linkedAttempt };
        return {
            action: "reject",
            status: 409,
            message: "This exam PIN has already been used for another exam. Please get a new PIN from the school."
        };
    }

    if (activeAttempt) {
        // The same signed-in student may continue on another computer (for example after a breakdown).
        if (signedInKey && signedInKey === activeAttempt.studentKey) {
            return { action: "resume", attempt: activeAttempt };
        }
        return {
            action: "reject",
            status: 409,
            message: "This exam is already in progress for this candidate on another device. Continue on that device, or ask the school for help."
        };
    }

    return { action: "create" };
}

module.exports = {
    EXAM_PASS_COOKIE,
    EXAM_PASS_TTL_MS,
    createPassToken,
    hashPassToken,
    passCookieHeader,
    loadExamPass,
    decideAttemptStart
};
