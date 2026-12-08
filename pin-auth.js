const PIN_RATE_WINDOW_MS = 10 * 60 * 1000;
// Students may share a school IP, so allow a classroom-sized burst.
const PIN_ATTEMPT_LIMIT = 300;
const PIN_FAILURE_LIMIT = 60;
const MAX_PIN_LENGTH = 32;
const { createPassToken, passCookieHeader } = require("./exam-pass");

function normalizePin(value) {
    if (typeof value === "number") {
        if (!Number.isSafeInteger(value) || value < 0) return null;
        return String(value);
    }

    if (typeof value !== "string") return null;
    const pin = value.trim();
    if (!pin || pin.length > MAX_PIN_LENGTH) return null;
    return pin;
}

function createUsePinHandler(Pin, { now = Date.now, logger = console.error } = {}) {
    const buckets = new Map();

    const cleanupTimer = setInterval(() => {
        const cutoff = now() - PIN_RATE_WINDOW_MS;
        for (const [ip, bucket] of buckets) {
            bucket.attempts = bucket.attempts.filter(timestamp => timestamp > cutoff);
            bucket.failures = bucket.failures.filter(timestamp => timestamp > cutoff);
            if (!bucket.attempts.length && !bucket.failures.length) {
                buckets.delete(ip);
            }
        }
    }, PIN_RATE_WINDOW_MS);
    if (typeof cleanupTimer.unref === "function") cleanupTimer.unref();

    return async function usePin(req, res) {
        const timestamp = now();
        const ip = req.ip || (req.socket && req.socket.remoteAddress) || "unknown";
        const cutoff = timestamp - PIN_RATE_WINDOW_MS;
        const bucket = buckets.get(ip) || { attempts: [], failures: [] };
        bucket.attempts = bucket.attempts.filter(attempt => attempt > cutoff);
        bucket.failures = bucket.failures.filter(failure => failure > cutoff);

        if (bucket.attempts.length >= PIN_ATTEMPT_LIMIT || bucket.failures.length >= PIN_FAILURE_LIMIT) {
            buckets.set(ip, bucket);
            return res.status(429).json({
                success: false,
                message: "Too many PIN attempts. Please wait a few minutes or ask the school for help."
            });
        }

        bucket.attempts.push(timestamp);
        buckets.set(ip, bucket);

        const body = req.body;
        const hasValidBody = body &&
            typeof body === "object" &&
            !Array.isArray(body) &&
            Object.keys(body).length === 1 &&
            Object.prototype.hasOwnProperty.call(body, "pin");
        const pin = hasValidBody ? normalizePin(body.pin) : null;
        if (pin === null) {
            bucket.failures.push(timestamp);
            return res.status(400).json({
                success: false,
                message: "Enter a valid exam PIN."
            });
        }

        try {
            const pass = createPassToken(timestamp);
            const consumedPin = await Pin.findOneAndUpdate(
                { pin, used: false },
                { $set: { used: true, passHash: pass.passHash, passExpiresAt: pass.passExpiresAt } },
                { new: true }
            );
            if (!consumedPin) {
                bucket.failures.push(timestamp);
                return res.status(401).json({
                    success: false,
                    message: "This PIN is invalid or has already been used. Please ask the school for help."
                });
            }

            // The exam pass cookie is what lets this browser start (one) exam.
            res.setHeader("Set-Cookie", passCookieHeader(pass.token, Boolean(req.secure)));
            return res.status(200).json({ success: true });
        } catch (error) {
            logger(error);
            return res.status(500).json({
                success: false,
                message: "Unable to verify this PIN. Please try again or ask the school for help."
            });
        }
    };
}

module.exports = { createUsePinHandler };
