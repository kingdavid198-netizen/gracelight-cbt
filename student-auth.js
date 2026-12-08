const crypto = require("node:crypto");
const { hashPassword, verifyPassword, getCookie, isSameOrigin } = require("./admin-auth");
const { normalizeRegistrationNumber } = require("./Student");

const STUDENT_SESSION_COOKIE = "student_session";
const STUDENT_SESSION_TTL_SECONDS = 6 * 60 * 60;
const MIN_SECRET_LENGTH = 32;
const LOGIN_MODES = new Set(["off", "optional", "required"]);

// A whole school may share one public IP, so the per-IP limits are generous.
const IP_WINDOW_MS = 10 * 60 * 1000;
const IP_ATTEMPT_LIMIT = 300;
const IP_FAILURE_LIMIT = 60;

// Per registration number: lock after repeated wrong codes, whether or not the number exists.
const STUDENT_FAILURE_WINDOW_MS = 15 * 60 * 1000;
const STUDENT_FAILURE_LIMIT = 10;
const STUDENT_LOCK_MS = 15 * 60 * 1000;
const MAX_TRACKED_KEYS = 20000;

const MAX_REGISTRATION_LENGTH = 64;
const MAX_CODE_LENGTH = 32;

function normalizeAccessCode(value) {
    if (typeof value !== "string") return "";
    const code = value.trim().toUpperCase().replace(/[\s-]+/g, "");
    if (!code || code.length > MAX_CODE_LENGTH) return "";
    return code;
}

function signStudentSession(secret, { studentId, codeVersion }, nowMs, ttlSeconds = STUDENT_SESSION_TTL_SECONDS) {
    const issuedAt = Math.floor(nowMs / 1000);
    const payload = Buffer.from(JSON.stringify({
        sub: "student",
        sid: String(studentId),
        cv: codeVersion,
        iat: issuedAt,
        exp: issuedAt + ttlSeconds
    })).toString("base64url");
    const signature = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
    return { token: `${payload}.${signature}`, expiresAt: (issuedAt + ttlSeconds) * 1000 };
}

function verifyStudentToken(token, secret, nowMs, ttlSeconds = STUDENT_SESSION_TTL_SECONDS) {
    if (typeof token !== "string" || !token || token.length > 2048) return null;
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
    if (!claims || claims.sub !== "student" ||
        typeof claims.sid !== "string" || !/^[a-f0-9]{24}$/i.test(claims.sid) ||
        !Number.isSafeInteger(claims.cv) ||
        !Number.isSafeInteger(claims.iat) || !Number.isSafeInteger(claims.exp) ||
        claims.iat > nowSeconds || claims.exp <= nowSeconds ||
        claims.exp - claims.iat !== ttlSeconds) {
        return null;
    }
    return claims;
}

function cookieAttributes(isProduction, maxAgeSeconds) {
    return [
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
        `Max-Age=${maxAgeSeconds}`,
        ...(isProduction ? ["Secure"] : [])
    ].join("; ");
}

function codeVersionOf(student) {
    const time = student && student.accessCodeUpdatedAt ? new Date(student.accessCodeUpdatedAt).getTime() : NaN;
    return Number.isSafeInteger(time) ? time : null;
}

function publicSessionStudent(student) {
    return {
        registrationNumber: student.registrationNumber,
        fullName: student.fullName,
        class: student.class || ""
    };
}

function setNoStore(res) {
    res.set("Cache-Control", "no-store");
    res.set("Pragma", "no-cache");
}

function createStudentAuth({
    Student,
    env = process.env,
    now = () => Date.now(),
    logger = console,
    sessionTtlSeconds = STUDENT_SESSION_TTL_SECONDS,
    studentFailureLimit = STUDENT_FAILURE_LIMIT,
    studentLockMs = STUDENT_LOCK_MS,
    ipAttemptLimit = IP_ATTEMPT_LIMIT,
    ipFailureLimit = IP_FAILURE_LIMIT
} = {}) {
    if (!Student) throw new TypeError("createStudentAuth requires a Student model");

    const ipBuckets = new Map();
    const studentBuckets = new Map();
    let dummyHashPromise = null;
    let configWarningLogged = false;

    const cleanupTimer = setInterval(() => {
        const currentTime = now();
        for (const [key, bucket] of ipBuckets) {
            pruneIpBucket(bucket, currentTime);
            if (!bucket.attempts.length && !bucket.failures.length) ipBuckets.delete(key);
        }
        for (const [key, bucket] of studentBuckets) {
            pruneStudentBucket(bucket, currentTime);
            if (!bucket.failures.length && bucket.lockedUntil <= currentTime) studentBuckets.delete(key);
        }
    }, Math.min(IP_WINDOW_MS, STUDENT_FAILURE_WINDOW_MS));
    if (typeof cleanupTimer.unref === "function") cleanupTimer.unref();

    function secret() {
        const value = typeof env.STUDENT_SESSION_SECRET === "string" ? env.STUDENT_SESSION_SECRET : "";
        if (value.length < MIN_SECRET_LENGTH) return "";
        if (env.SESSION_SECRET && value === env.SESSION_SECRET) return "";
        return value;
    }

    function logConfigProblemOnce() {
        if (configWarningLogged) return;
        configWarningLogged = true;
        logger.error(
            "Student login unavailable: STUDENT_SESSION_SECRET must be set, at least " +
            `${MIN_SECRET_LENGTH} characters, and different from SESSION_SECRET.`
        );
    }

    function loginMode() {
        const requested = String(env.STUDENT_LOGIN_MODE || "off").trim().toLowerCase();
        const mode = LOGIN_MODES.has(requested) ? requested : "off";
        if (mode !== "off" && !secret()) {
            logConfigProblemOnce();
            return "off";
        }
        return mode;
    }

    function pruneIpBucket(bucket, currentTime) {
        const cutoff = currentTime - IP_WINDOW_MS;
        bucket.attempts = bucket.attempts.filter(timestamp => timestamp > cutoff);
        bucket.failures = bucket.failures.filter(timestamp => timestamp > cutoff);
    }

    function pruneStudentBucket(bucket, currentTime) {
        const cutoff = currentTime - STUDENT_FAILURE_WINDOW_MS;
        bucket.failures = bucket.failures.filter(timestamp => timestamp > cutoff);
    }

    function boundedGet(map, key, factory) {
        let bucket = map.get(key);
        if (!bucket) {
            if (map.size >= MAX_TRACKED_KEYS) {
                // Drop the oldest entry so an attacker cannot grow memory without limit.
                const oldestKey = map.keys().next().value;
                map.delete(oldestKey);
            }
            bucket = factory();
            map.set(key, bucket);
        }
        return bucket;
    }

    function dummyHash() {
        if (!dummyHashPromise) {
            dummyHashPromise = hashPassword(crypto.randomBytes(16).toString("hex"));
        }
        return dummyHashPromise;
    }

    function clearCookieHeader() {
        const isProduction = env.NODE_ENV === "production";
        return `${STUDENT_SESSION_COOKIE}=; ${cookieAttributes(isProduction, 0)}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    }

    async function loadSessionStudent(req) {
        const sessionSecret = secret();
        if (!sessionSecret) return null;
        const claims = verifyStudentToken(getCookie(req, STUDENT_SESSION_COOKIE), sessionSecret, now(), sessionTtlSeconds);
        if (!claims) return null;

        const student = await Student.findById(claims.sid)
            .select("registrationNumber fullName class active accessCodeUpdatedAt")
            .lean();
        // A deactivated student or a reset code ends every existing session.
        if (!student || student.active === false || codeVersionOf(student) !== claims.cv) return null;
        return { claims, student };
    }

    async function login(req, res) {
        setNoStore(res);
        if (!isSameOrigin(req)) {
            return res.status(403).json({ success: false, message: "Request origin is not allowed" });
        }
        if (loginMode() === "off") {
            return res.status(503).json({ success: false, message: "Student login is not available yet. Use your exam PIN." });
        }
        const sessionSecret = secret();

        const currentTime = now();
        const ip = req.ip || (req.socket && req.socket.remoteAddress) || "unknown";
        const ipBucket = boundedGet(ipBuckets, ip, () => ({ attempts: [], failures: [] }));
        pruneIpBucket(ipBucket, currentTime);
        if (ipBucket.attempts.length >= ipAttemptLimit || ipBucket.failures.length >= ipFailureLimit) {
            res.set("Retry-After", String(Math.ceil(IP_WINDOW_MS / 1000)));
            return res.status(429).json({
                success: false,
                message: "Too many sign-in attempts from this network. Please wait a few minutes or ask the school for help."
            });
        }
        ipBucket.attempts.push(currentTime);

        const body = req.body;
        const validShape = body && typeof body === "object" && !Array.isArray(body) &&
            Object.keys(body).every(key => key === "registrationNumber" || key === "accessCode");
        const registrationNumber = validShape ? normalizeRegistrationNumber(body.registrationNumber) : "";
        const accessCode = validShape ? normalizeAccessCode(body.accessCode) : "";
        if (!registrationNumber || registrationNumber.length > MAX_REGISTRATION_LENGTH || !accessCode) {
            ipBucket.failures.push(currentTime);
            return res.status(400).json({ success: false, message: "Enter your registration number and access code." });
        }

        const studentBucket = boundedGet(studentBuckets, registrationNumber, () => ({ failures: [], lockedUntil: 0 }));
        pruneStudentBucket(studentBucket, currentTime);
        if (studentBucket.lockedUntil > currentTime) {
            const minutes = Math.max(1, Math.ceil((studentBucket.lockedUntil - currentTime) / 60000));
            res.set("Retry-After", String(Math.ceil((studentBucket.lockedUntil - currentTime) / 1000)));
            return res.status(429).json({
                success: false,
                message: `Too many wrong attempts for this registration number. Try again in ${minutes} minute(s) or ask the school for help.`
            });
        }

        let student;
        let validCode;
        try {
            student = await Student.findOne({ registrationNumber })
                .select("+accessCodeHash registrationNumber fullName class active accessCodeUpdatedAt")
                .lean();
            // Always run one scrypt check so unknown numbers take as long as known ones.
            const hashToCheck = student && typeof student.accessCodeHash === "string"
                ? student.accessCodeHash
                : await dummyHash();
            validCode = await verifyPassword(accessCode, hashToCheck);
        } catch (error) {
            logger.error(`Student login failed: ${error && error.name ? error.name : "Error"}`);
            return res.status(500).json({ success: false, message: "Unable to sign in right now. Please try again or ask the school for help." });
        }

        const codeVersion = codeVersionOf(student);
        if (!student || !validCode || student.active === false || codeVersion === null) {
            ipBucket.failures.push(currentTime);
            studentBucket.failures.push(currentTime);
            if (studentBucket.failures.length >= studentFailureLimit) {
                studentBucket.lockedUntil = currentTime + studentLockMs;
                studentBucket.failures = [];
            }
            return res.status(401).json({
                success: false,
                message: "Registration number or access code is incorrect. Please check and try again, or ask the school for help."
            });
        }

        studentBuckets.delete(registrationNumber);
        const session = signStudentSession(sessionSecret, { studentId: student._id, codeVersion }, currentTime, sessionTtlSeconds);
        const isProduction = env.NODE_ENV === "production";
        res.set("Set-Cookie", `${STUDENT_SESSION_COOKIE}=${session.token}; ${cookieAttributes(isProduction, sessionTtlSeconds)}`);
        return res.json({ success: true, student: publicSessionStudent(student), expiresAt: session.expiresAt });
    }

    async function session(req, res) {
        setNoStore(res);
        let current;
        try {
            current = await loadSessionStudent(req);
        } catch (error) {
            logger.error(`Student session check failed: ${error && error.name ? error.name : "Error"}`);
            return res.status(500).json({ success: false, message: "Unable to check your sign-in right now." });
        }
        if (!current) {
            if (getCookie(req, STUDENT_SESSION_COOKIE)) res.set("Set-Cookie", clearCookieHeader());
            return res.status(401).json({ success: false, message: "Not signed in" });
        }
        return res.json({
            success: true,
            student: publicSessionStudent(current.student),
            expiresAt: current.claims.exp * 1000
        });
    }

    function logout(req, res) {
        setNoStore(res);
        if (!isSameOrigin(req)) {
            return res.status(403).json({ success: false, message: "Request origin is not allowed" });
        }
        res.set("Set-Cookie", clearCookieHeader());
        return res.json({ success: true });
    }

    function mode(req, res) {
        setNoStore(res);
        return res.json({ success: true, mode: loginMode() });
    }

    // For later steps: routes that must know which student is calling.
    async function requireStudent(req, res, next) {
        let current;
        try {
            current = await loadSessionStudent(req);
        } catch (error) {
            logger.error(`Student session check failed: ${error && error.name ? error.name : "Error"}`);
            return res.status(500).json({ success: false, message: "Unable to check your sign-in right now." });
        }
        if (!current) return res.status(401).json({ success: false, message: "Student sign-in required" });
        if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !isSameOrigin(req)) {
            return res.status(403).json({ success: false, message: "Request origin is not allowed" });
        }
        req.student = { id: String(current.student._id), ...publicSessionStudent(current.student) };
        return next();
    }

    // The signed-in student for this request, or null. Throws only if the database lookup fails.
    async function currentStudent(req) {
        const current = await loadSessionStudent(req);
        return current ? { id: String(current.student._id), ...publicSessionStudent(current.student) } : null;
    }

    return { login, logout, session, mode, requireStudent, loginMode, currentStudent };
}

function registerStudentAuthRoutes(app, studentAuth) {
    app.get("/student/login-mode", studentAuth.mode);
    app.post("/student/login", studentAuth.login);
    app.get("/student/session", studentAuth.session);
    app.post("/student/logout", studentAuth.logout);
}

module.exports = {
    createStudentAuth,
    registerStudentAuthRoutes,
    normalizeAccessCode,
    signStudentSession,
    verifyStudentToken,
    STUDENT_SESSION_COOKIE,
    STUDENT_SESSION_TTL_SECONDS,
    MIN_SECRET_LENGTH
};
