const crypto = require("node:crypto");
const { promisify } = require("node:util");
const { clientIp } = require("./client-ip");

const scrypt = promisify(crypto.scrypt);
const SESSION_COOKIE = "admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_ATTEMPT_LIMIT = 5;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const PASSWORD_HASH_PATTERN = /^scrypt\$([a-f0-9]{32})\$([a-f0-9]{128})$/i;

async function hashPassword(password, salt = crypto.randomBytes(16)) {
    if (typeof password !== "string" || !password.length) {
        throw new TypeError("Password must be a non-empty string");
    }

    const derivedKey = await scrypt(password, salt, 64, SCRYPT_OPTIONS);
    return `scrypt$${salt.toString("hex")}$${derivedKey.toString("hex")}`;
}

async function verifyPassword(password, passwordHash) {
    const match = typeof passwordHash === "string" ? PASSWORD_HASH_PATTERN.exec(passwordHash) : null;
    if (!match || typeof password !== "string" || password.length > 1024) return false;

    const salt = Buffer.from(match[1], "hex");
    const expected = Buffer.from(match[2], "hex");
    const actual = await scrypt(password, salt, expected.length, SCRYPT_OPTIONS);
    return crypto.timingSafeEqual(actual, expected);
}

function signSession(secret, nowMs) {
    const issuedAt = Math.floor(nowMs / 1000);
    const payload = Buffer.from(JSON.stringify({
        sub: "admin",
        iat: issuedAt,
        exp: issuedAt + SESSION_TTL_SECONDS
    })).toString("base64url");
    const signature = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
    return { token: `${payload}.${signature}`, expiresAt: (issuedAt + SESSION_TTL_SECONDS) * 1000 };
}

function verifySession(token, secret, nowMs) {
    if (typeof token !== "string" || token.length > 2048) return null;
    const parts = token.split(".");
    if (parts.length !== 2 || !/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]+$/.test(parts[1])) {
        return null;
    }

    const expected = crypto.createHmac("sha256", secret).update(parts[0]).digest();
    const supplied = Buffer.from(parts[1], "base64url");
    if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) return null;

    let claims;
    try {
        claims = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    } catch {
        return null;
    }

    const nowSeconds = Math.floor(nowMs / 1000);
    if (!claims || claims.sub !== "admin" ||
        !Number.isSafeInteger(claims.iat) || !Number.isSafeInteger(claims.exp) ||
        claims.iat > nowSeconds || claims.exp <= nowSeconds ||
        claims.exp - claims.iat !== SESSION_TTL_SECONDS) {
        return null;
    }

    return claims;
}

function getCookie(req, name) {
    const cookies = String(req.headers.cookie || "").split(";");
    for (const cookie of cookies) {
        const separator = cookie.indexOf("=");
        if (separator === -1) continue;
        if (cookie.slice(0, separator).trim() === name) {
            return cookie.slice(separator + 1).trim();
        }
    }
    return "";
}

function isSameOrigin(req) {
    const host = req.get("host");
    const origin = req.get("origin");
    if (!host || !origin) return false;

    try {
        const parsedOrigin = new URL(origin);
        return parsedOrigin.host.toLowerCase() === host.toLowerCase() &&
            parsedOrigin.protocol === `${req.protocol}:`;
    } catch {
        return false;
    }
}

function cookieAttributes(isProduction, maxAgeSeconds = SESSION_TTL_SECONDS) {
    return [
        "Path=/",
        "HttpOnly",
        "SameSite=Strict",
        `Max-Age=${maxAgeSeconds}`,
        ...(isProduction ? ["Secure"] : [])
    ].join("; ");
}

function createAdminAuth({
    env = process.env,
    now = () => Date.now(),
    logger = console,
    loginWindowMs = LOGIN_WINDOW_MS,
    loginAttemptLimit = LOGIN_ATTEMPT_LIMIT
} = {}) {
    const failedLoginBuckets = new Map();
    const bucketCleanup = setInterval(() => {
        const currentTime = now();
        for (const [ip, bucket] of failedLoginBuckets) {
            if (currentTime >= bucket.resetAt) failedLoginBuckets.delete(ip);
        }
    }, loginWindowMs);
    if (typeof bucketCleanup.unref === "function") bucketCleanup.unref();

    function missingConfiguration() {
        const missing = [];
        if (!env.ADMIN_PASSWORD_HASH) missing.push("ADMIN_PASSWORD_HASH");
        if (!env.SESSION_SECRET) missing.push("SESSION_SECRET");
        return missing;
    }

    function unauthenticated(res) {
        return res.status(401).json({ success: false, message: "Admin authentication required" });
    }

    function requireAdmin(req, res, next) {
        if (missingConfiguration().length || !PASSWORD_HASH_PATTERN.test(env.ADMIN_PASSWORD_HASH || "")) {
            return unauthenticated(res);
        }

        const claims = verifySession(getCookie(req, SESSION_COOKIE), env.SESSION_SECRET, now());
        if (!claims) return unauthenticated(res);

        if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !isSameOrigin(req)) {
            return res.status(403).json({ success: false, message: "Request origin is not allowed" });
        }

        req.admin = claims;
        return next();
    }

    async function login(req, res) {
        if (!isSameOrigin(req)) {
            return res.status(403).json({ success: false, message: "Request origin is not allowed" });
        }

        const missing = missingConfiguration();
        if (missing.length) {
            logger.error(`Admin login unavailable: missing ${missing.join(" and ")} environment variable(s).`);
            return res.status(503).json({ success: false, message: "Admin login is not configured" });
        }
        if (!PASSWORD_HASH_PATTERN.test(env.ADMIN_PASSWORD_HASH)) {
            logger.error("Admin login unavailable: ADMIN_PASSWORD_HASH must use the supported scrypt format.");
            return res.status(503).json({ success: false, message: "Admin login is not configured" });
        }

        const ip = clientIp(req);
        const currentTime = now();
        let bucket = failedLoginBuckets.get(ip);
        if (!bucket || currentTime >= bucket.resetAt) {
            bucket = { attempts: 0, resetAt: currentTime + loginWindowMs };
            failedLoginBuckets.set(ip, bucket);
        }
        if (bucket.attempts >= loginAttemptLimit) {
            res.set("Retry-After", String(Math.max(1, Math.ceil((bucket.resetAt - currentTime) / 1000))));
            return res.status(429).json({ success: false, message: "Too many login attempts" });
        }
        bucket.attempts++;

        const password = req.body && typeof req.body.password === "string" ? req.body.password : "";
        let validPassword;
        try {
            validPassword = await verifyPassword(password, env.ADMIN_PASSWORD_HASH);
        } catch (error) {
            logger.error(`Admin password verification failed: ${error.name || "Error"}`);
            return res.status(503).json({ success: false, message: "Admin login is temporarily unavailable" });
        }
        if (!validPassword) {
            return res.status(401).json({ success: false, message: "Invalid admin credentials" });
        }

        failedLoginBuckets.delete(ip);
        const session = signSession(env.SESSION_SECRET, currentTime);
        const isProduction = env.NODE_ENV === "production";
        res.set("Set-Cookie", `${SESSION_COOKIE}=${session.token}; ${cookieAttributes(isProduction)}`);
        return res.json({ success: true, expiresAt: session.expiresAt });
    }

    function logout(req, res) {
        if (!isSameOrigin(req)) {
            return res.status(403).json({ success: false, message: "Request origin is not allowed" });
        }

        const isProduction = env.NODE_ENV === "production";
        res.set("Set-Cookie", `${SESSION_COOKIE}=; ${cookieAttributes(isProduction, 0)}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`);
        return res.json({ success: true });
    }

    function session(req, res) {
        return res.json({ success: true, expiresAt: req.admin.exp * 1000 });
    }

    return { login, logout, requireAdmin, session };
}

module.exports = {
    createAdminAuth,
    hashPassword,
    verifyPassword,
    getCookie,
    isSameOrigin,
    SESSION_COOKIE,
    SESSION_TTL_SECONDS
};
