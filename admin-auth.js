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
const MIN_PASSWORD_LENGTH = 10;
const MAX_PASSWORD_LENGTH = 200;
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const CREDENTIAL_CACHE_MS = 30 * 1000;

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

// pv is the password version: changing or resetting the password bumps it, which ends
// every session signed before the change. Sessions issued before this existed count as 0.
function signSession(secret, nowMs, passwordVersion = 0) {
    const issuedAt = Math.floor(nowMs / 1000);
    const payload = Buffer.from(JSON.stringify({
        sub: "admin",
        iat: issuedAt,
        exp: issuedAt + SESSION_TTL_SECONDS,
        ...(passwordVersion ? { pv: passwordVersion } : {})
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
        claims.exp - claims.iat !== SESSION_TTL_SECONDS ||
        (claims.pv !== undefined && (!Number.isSafeInteger(claims.pv) || claims.pv < 0))) {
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

function passwordProblem(password) {
    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
        return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (password.length > MAX_PASSWORD_LENGTH) return "That password is too long.";
    return "";
}

/**
 * store (optional) keeps a password set from the dashboard or a reset link, so it survives
 * without editing Render settings. Without a store, ADMIN_PASSWORD_HASH is the only password.
 *   load() -> { passwordHash, passwordVersion } | null
 *   setPassword(hash) -> new passwordVersion
 *   saveResetToken(tokenHash, expiresAt, nowMs) -> true, or false if one was sent moments ago
 *   resetWithToken(tokenHash, newHash, nowMs) -> new passwordVersion, or null if invalid/expired
 * sendResetEmail({ to, link }) sends the reset link; recovery goes only to ADMIN_RECOVERY_EMAIL.
 */
function createAdminAuth({
    env = process.env,
    now = () => Date.now(),
    logger = console,
    loginWindowMs = LOGIN_WINDOW_MS,
    loginAttemptLimit = LOGIN_ATTEMPT_LIMIT,
    store = null,
    sendResetEmail = null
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

    let credentialCache = null;
    async function currentCredentials({ fresh = false } = {}) {
        const fromEnv = { passwordHash: env.ADMIN_PASSWORD_HASH, passwordVersion: 0 };
        if (!store) return fromEnv;
        const currentTime = now();
        if (!fresh && credentialCache && currentTime - credentialCache.at < CREDENTIAL_CACHE_MS) {
            return credentialCache.value;
        }
        try {
            const saved = await store.load();
            const value = {
                passwordHash: saved && PASSWORD_HASH_PATTERN.test(saved.passwordHash || "") ? saved.passwordHash : env.ADMIN_PASSWORD_HASH,
                passwordVersion: saved && Number.isSafeInteger(saved.passwordVersion) ? saved.passwordVersion : 0
            };
            credentialCache = { value, at: currentTime };
            return value;
        } catch (error) {
            logger.error(`Admin credential lookup failed: ${error.name || "Error"}`);
            return credentialCache ? credentialCache.value : fromEnv;
        }
    }

    function setSessionCookie(res, passwordVersion) {
        const session = signSession(env.SESSION_SECRET, now(), passwordVersion);
        const isProduction = env.NODE_ENV === "production";
        res.set("Set-Cookie", `${SESSION_COOKIE}=${session.token}; ${cookieAttributes(isProduction)}`);
        return session;
    }

    function takeAttempt(req, res) {
        const ip = clientIp(req);
        const currentTime = now();
        let bucket = failedLoginBuckets.get(ip);
        if (!bucket || currentTime >= bucket.resetAt) {
            bucket = { attempts: 0, resetAt: currentTime + loginWindowMs };
            failedLoginBuckets.set(ip, bucket);
        }
        if (bucket.attempts >= loginAttemptLimit) {
            res.set("Retry-After", String(Math.max(1, Math.ceil((bucket.resetAt - currentTime) / 1000))));
            res.status(429).json({ success: false, message: "Too many attempts. Please wait and try again." });
            return null;
        }
        bucket.attempts++;
        return ip;
    }

    function unauthenticated(res) {
        return res.status(401).json({ success: false, message: "Admin authentication required" });
    }

    async function requireAdmin(req, res, next) {
        if (missingConfiguration().length || !PASSWORD_HASH_PATTERN.test(env.ADMIN_PASSWORD_HASH || "")) {
            return unauthenticated(res);
        }

        const claims = verifySession(getCookie(req, SESSION_COOKIE), env.SESSION_SECRET, now());
        if (!claims) return unauthenticated(res);
        const { passwordVersion } = await currentCredentials();
        if ((claims.pv || 0) !== passwordVersion) return unauthenticated(res);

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

        const ip = takeAttempt(req, res);
        if (!ip) return;

        const password = req.body && typeof req.body.password === "string" ? req.body.password : "";
        const credentials = await currentCredentials({ fresh: true });
        let validPassword;
        try {
            validPassword = await verifyPassword(password, credentials.passwordHash);
        } catch (error) {
            logger.error(`Admin password verification failed: ${error.name || "Error"}`);
            return res.status(503).json({ success: false, message: "Admin login is temporarily unavailable" });
        }
        if (!validPassword) {
            return res.status(401).json({ success: false, message: "Invalid admin credentials" });
        }

        failedLoginBuckets.delete(ip);
        const session = setSessionCookie(res, credentials.passwordVersion);
        return res.json({ success: true, expiresAt: session.expiresAt });
    }

    // Logged in: change the password (needs the current one). Other devices are signed out.
    async function changePassword(req, res) {
        if (!store) return res.status(503).json({ success: false, message: "Changing the password here is not available." });
        const ip = takeAttempt(req, res);
        if (!ip) return;
        const body = req.body || {};
        const problem = passwordProblem(body.newPassword);
        if (problem) return res.status(400).json({ success: false, message: problem });

        const credentials = await currentCredentials({ fresh: true });
        let valid = false;
        try {
            valid = await verifyPassword(typeof body.currentPassword === "string" ? body.currentPassword : "", credentials.passwordHash);
        } catch {
            valid = false;
        }
        if (!valid) return res.status(400).json({ success: false, message: "Your current password is not correct." });

        failedLoginBuckets.delete(ip);
        const version = await store.setPassword(await hashPassword(body.newPassword));
        credentialCache = null;
        setSessionCookie(res, version);
        logger.info("Admin password changed from the dashboard.");
        return res.json({ success: true });
    }

    // Forgotten password: email a one-time link to the recovery address. Same answer either way.
    async function forgotPassword(req, res) {
        if (!isSameOrigin(req)) {
            return res.status(403).json({ success: false, message: "Request origin is not allowed" });
        }
        const recoveryEmail = env.ADMIN_RECOVERY_EMAIL;
        const baseUrl = String(env.PUBLIC_BASE_URL || env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");
        if (!store || !sendResetEmail || !recoveryEmail || !baseUrl) {
            return res.status(503).json({ success: false, message: "Password reset by email is not set up yet." });
        }
        if (!takeAttempt(req, res)) return;

        const token = crypto.randomBytes(32).toString("base64url");
        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
        const currentTime = now();
        try {
            const saved = await store.saveResetToken(tokenHash, new Date(currentTime + RESET_TOKEN_TTL_MS), currentTime);
            if (saved) {
                await sendResetEmail({ to: recoveryEmail, link: `${baseUrl}/admin-reset.html#token=${token}` });
                logger.info("Admin password reset link sent.");
            }
        } catch (error) {
            logger.error(`Admin password reset email failed: ${error.message || error.name || "Error"}`);
            return res.status(502).json({ success: false, message: "The reset email could not be sent. Please try again in a few minutes." });
        }
        const masked = recoveryEmail.replace(/^(.{3}).*(@.*)$/, "$1***$2");
        return res.json({ success: true, message: `A reset link has been sent to ${masked}. It works once and expires in 30 minutes.` });
    }

    // Reset link: set a new password with the token from the email.
    async function resetPassword(req, res) {
        if (!isSameOrigin(req)) {
            return res.status(403).json({ success: false, message: "Request origin is not allowed" });
        }
        if (!store) return res.status(503).json({ success: false, message: "Password reset is not available." });
        if (!takeAttempt(req, res)) return;
        const body = req.body || {};
        const token = typeof body.token === "string" ? body.token : "";
        const problem = passwordProblem(body.newPassword);
        if (problem) return res.status(400).json({ success: false, message: problem });
        if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) {
            return res.status(400).json({ success: false, message: "This reset link is not valid. Request a new one." });
        }

        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
        const version = await store.resetWithToken(tokenHash, await hashPassword(body.newPassword), now());
        if (version === null || version === undefined) {
            return res.status(400).json({ success: false, message: "This reset link has expired or was already used. Request a new one." });
        }
        credentialCache = null;
        logger.info("Admin password reset with an emailed link.");
        return res.json({ success: true });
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

    return { login, logout, requireAdmin, session, changePassword, forgotPassword, resetPassword };
}

module.exports = {
    createAdminAuth,
    hashPassword,
    verifyPassword,
    getCookie,
    isSameOrigin,
    passwordProblem,
    SESSION_COOKIE,
    SESSION_TTL_SECONDS
};
