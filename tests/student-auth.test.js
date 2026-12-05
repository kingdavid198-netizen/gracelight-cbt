const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { once } = require("node:events");
const { hashPassword } = require("../admin-auth");
const {
    createStudentAuth,
    registerStudentAuthRoutes,
    normalizeAccessCode,
    STUDENT_SESSION_COOKIE,
    STUDENT_SESSION_TTL_SECONDS
} = require("../student-auth");

const STUDENT_SECRET = "student-session-secret-for-tests-only-0123456789";
const ADMIN_SECRET = "admin-session-secret-for-tests-only-9876543210";
const ID_A = "64b000000000000000000001";
const ID_B = "64b000000000000000000002";

function makeStudentModel(records) {
    function query(value) {
        return {
            select() { return this; },
            lean() { return Promise.resolve(value ? { ...value } : null); }
        };
    }
    return {
        findOne(filter) {
            return query(records.find(student => student.registrationNumber === filter.registrationNumber));
        },
        findById(id) {
            return query(records.find(student => String(student._id) === String(id)));
        }
    };
}

async function makeRecords() {
    return [
        {
            _id: ID_A,
            registrationNumber: "GLT-001",
            fullName: "Ada Student",
            class: "JSS1",
            active: true,
            accessCodeHash: await hashPassword("ABC234"),
            accessCodeUpdatedAt: new Date("2026-12-01T10:00:00.000Z")
        },
        {
            _id: ID_B,
            registrationNumber: "GLT-002",
            fullName: "Bola Student",
            class: "JSS2",
            active: true,
            accessCodeHash: await hashPassword("XYZ789"),
            accessCodeUpdatedAt: new Date("2026-12-01T10:00:00.000Z")
        }
    ];
}

async function startTestServer({ records, env = {}, now, ...options } = {}) {
    const app = express();
    app.set("trust proxy", 1);
    app.use(express.json());
    const studentAuth = createStudentAuth({
        Student: makeStudentModel(records),
        env: {
            STUDENT_LOGIN_MODE: "optional",
            STUDENT_SESSION_SECRET: STUDENT_SECRET,
            SESSION_SECRET: ADMIN_SECRET,
            ...env
        },
        now,
        logger: { error() {} },
        ...options
    });
    registerStudentAuthRoutes(app, studentAuth);
    app.get("/student-only", studentAuth.requireStudent, (req, res) => res.json({ student: req.student }));
    app.post("/student-only", studentAuth.requireStudent, (req, res) => res.json({ student: req.student }));

    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    return {
        baseUrl,
        close: () => new Promise(resolve => {
            server.close(resolve);
            server.closeAllConnections();
        })
    };
}

function login(baseUrl, body, headers = {}) {
    return fetch(`${baseUrl}/student/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: baseUrl, ...headers },
        body: JSON.stringify(body)
    });
}

function cookieFrom(response) {
    const setCookie = response.headers.get("set-cookie");
    assert.ok(setCookie, "expected a Set-Cookie header");
    return setCookie.split(";")[0];
}

function getSession(baseUrl, cookie) {
    return fetch(`${baseUrl}/student/session`, { headers: cookie ? { Cookie: cookie } : {} });
}

test("access codes are normalized for case, spaces and dashes", () => {
    assert.equal(normalizeAccessCode(" abc 234 "), "ABC234");
    assert.equal(normalizeAccessCode("abc-234"), "ABC234");
    assert.equal(normalizeAccessCode(""), "");
    assert.equal(normalizeAccessCode(123456), "");
    assert.equal(normalizeAccessCode("A".repeat(33)), "");
});

test("student login is off by default and refuses sign-in", async t => {
    const context = await startTestServer({ records: await makeRecords(), env: { STUDENT_LOGIN_MODE: undefined } });
    t.after(context.close);

    const modeResponse = await fetch(`${context.baseUrl}/student/login-mode`);
    assert.deepEqual(await modeResponse.json(), { success: true, mode: "off" });

    const response = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" });
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("set-cookie"), null);
});

test("an enabled mode falls back to off when the student secret is missing, short or reused", async t => {
    for (const env of [
        { STUDENT_SESSION_SECRET: undefined },
        { STUDENT_SESSION_SECRET: "too-short" },
        { STUDENT_SESSION_SECRET: ADMIN_SECRET }
    ]) {
        const context = await startTestServer({ records: await makeRecords(), env: { STUDENT_LOGIN_MODE: "required", ...env } });
        const modeResponse = await fetch(`${context.baseUrl}/student/login-mode`);
        assert.equal((await modeResponse.json()).mode, "off");
        const response = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" });
        assert.equal(response.status, 503);
        await context.close();
    }
    t.diagnostic("missing, short and reused secrets all disable student login");
});

test("unknown login modes are treated as off", async t => {
    const context = await startTestServer({ records: await makeRecords(), env: { STUDENT_LOGIN_MODE: "everyone" } });
    t.after(context.close);
    const modeResponse = await fetch(`${context.baseUrl}/student/login-mode`);
    assert.equal((await modeResponse.json()).mode, "off");
});

test("correct registration number and code sign in with a safe cookie and no secrets in the response", async t => {
    const context = await startTestServer({ records: await makeRecords() });
    t.after(context.close);

    const response = await login(context.baseUrl, { registrationNumber: " glt-001 ", accessCode: "abc 234" });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/i);
    const setCookie = response.headers.get("set-cookie");
    assert.match(setCookie, new RegExp(`^${STUDENT_SESSION_COOKIE}=`));
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.match(setCookie, new RegExp(`Max-Age=${STUDENT_SESSION_TTL_SECONDS}`));
    assert.doesNotMatch(setCookie, /Secure/);

    const body = await response.json();
    assert.deepEqual(body.student, { registrationNumber: "GLT-001", fullName: "Ada Student", class: "JSS1" });
    assert.equal(JSON.stringify(body).includes("accessCodeHash"), false);
    assert.equal(JSON.stringify(body).includes(ID_A), false);

    const sessionResponse = await getSession(context.baseUrl, cookieFrom(response));
    assert.equal(sessionResponse.status, 200);
    assert.match(sessionResponse.headers.get("cache-control"), /no-store/i);
    assert.equal((await sessionResponse.json()).student.registrationNumber, "GLT-001");
});

test("the session cookie is Secure in production", async t => {
    const context = await startTestServer({ records: await makeRecords(), env: { NODE_ENV: "production" } });
    t.after(context.close);
    const response = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("set-cookie"), /Secure/);
});

test("wrong codes and unknown registration numbers get the same answer", async t => {
    const context = await startTestServer({ records: await makeRecords() });
    t.after(context.close);

    const wrongCode = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "WRONG1" });
    const unknown = await login(context.baseUrl, { registrationNumber: "NOPE-999", accessCode: "ABC234" });
    assert.equal(wrongCode.status, 401);
    assert.equal(unknown.status, 401);
    assert.deepEqual(await wrongCode.json(), await unknown.json());
    assert.equal(wrongCode.headers.get("set-cookie"), null);
});

test("malformed sign-in bodies are rejected", async t => {
    const context = await startTestServer({ records: await makeRecords() });
    t.after(context.close);

    for (const body of [
        {},
        { registrationNumber: "GLT-001" },
        { registrationNumber: "GLT-001", accessCode: "" },
        { registrationNumber: "GLT-001", accessCode: "ABC234", admin: true },
        { registrationNumber: { $ne: "" }, accessCode: "ABC234" },
        { registrationNumber: "X".repeat(65), accessCode: "ABC234" }
    ]) {
        const response = await login(context.baseUrl, body);
        assert.equal(response.status, 400, JSON.stringify(body));
    }
});

test("cross-origin sign-in and sign-out are refused", async t => {
    const context = await startTestServer({ records: await makeRecords() });
    t.after(context.close);

    const response = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" }, { Origin: "https://evil.example" });
    assert.equal(response.status, 403);
    const noOrigin = await fetch(`${context.baseUrl}/student/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationNumber: "GLT-001", accessCode: "ABC234" })
    });
    assert.equal(noOrigin.status, 403);
    const logout = await fetch(`${context.baseUrl}/student/logout`, { method: "POST", headers: { Origin: "https://evil.example" } });
    assert.equal(logout.status, 403);
});

test("repeated wrong codes lock that registration number, even with the right code, without affecting others", async t => {
    let currentTime = Date.parse("2026-12-05T09:00:00.000Z");
    const context = await startTestServer({
        records: await makeRecords(),
        now: () => currentTime,
        studentFailureLimit: 3,
        studentLockMs: 15 * 60 * 1000
    });
    t.after(context.close);

    for (let attempt = 0; attempt < 3; attempt++) {
        const response = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "WRONG1" });
        assert.equal(response.status, 401);
    }
    const locked = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" });
    assert.equal(locked.status, 429);
    assert.ok(Number(locked.headers.get("retry-after")) > 0);

    const otherStudent = await login(context.baseUrl, { registrationNumber: "GLT-002", accessCode: "XYZ789" });
    assert.equal(otherStudent.status, 200);

    currentTime += 15 * 60 * 1000 + 1000;
    const afterLock = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" });
    assert.equal(afterLock.status, 200);
});

test("unknown registration numbers lock the same way, so locks do not reveal who exists", async t => {
    const context = await startTestServer({ records: await makeRecords(), studentFailureLimit: 2 });
    t.after(context.close);

    for (let attempt = 0; attempt < 2; attempt++) {
        assert.equal((await login(context.baseUrl, { registrationNumber: "NOPE-1", accessCode: "WRONG1" })).status, 401);
    }
    assert.equal((await login(context.baseUrl, { registrationNumber: "NOPE-1", accessCode: "WRONG1" })).status, 429);
});

test("too many failures from one network are throttled", async t => {
    const context = await startTestServer({ records: await makeRecords(), ipFailureLimit: 3, studentFailureLimit: 100 });
    t.after(context.close);

    for (let attempt = 0; attempt < 3; attempt++) {
        assert.equal((await login(context.baseUrl, { registrationNumber: `R-${attempt}`, accessCode: "WRONG1" })).status, 401);
    }
    const throttled = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" });
    assert.equal(throttled.status, 429);
});

test("a deactivated student cannot sign in and an existing session ends", async t => {
    const records = await makeRecords();
    const context = await startTestServer({ records });
    t.after(context.close);

    const response = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" });
    const cookie = cookieFrom(response);
    records[0].active = false;

    const sessionResponse = await getSession(context.baseUrl, cookie);
    assert.equal(sessionResponse.status, 401);
    assert.match(sessionResponse.headers.get("set-cookie"), /Max-Age=0/);

    const again = await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" });
    assert.equal(again.status, 401);
});

test("resetting a student's code ends sessions made with the old code", async t => {
    const records = await makeRecords();
    const context = await startTestServer({ records });
    t.after(context.close);

    const cookie = cookieFrom(await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" }));
    assert.equal((await getSession(context.baseUrl, cookie)).status, 200);

    records[0].accessCodeHash = await hashPassword("NEW234");
    records[0].accessCodeUpdatedAt = new Date("2026-12-05T09:00:00.000Z");
    assert.equal((await getSession(context.baseUrl, cookie)).status, 401);
    assert.equal((await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" })).status, 401);
    assert.equal((await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "NEW234" })).status, 200);
});

test("tampered, foreign and expired session cookies are rejected", async t => {
    let currentTime = Date.parse("2026-12-05T09:00:00.000Z");
    const context = await startTestServer({ records: await makeRecords(), now: () => currentTime });
    t.after(context.close);

    const cookie = cookieFrom(await login(context.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" }));
    const [name, token] = cookie.split("=");
    const [payload, signature] = token.split(".");

    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    claims.sid = ID_B;
    const forgedPayload = Buffer.from(JSON.stringify(claims)).toString("base64url");
    assert.equal((await getSession(context.baseUrl, `${name}=${forgedPayload}.${signature}`)).status, 401);
    assert.equal((await getSession(context.baseUrl, `${name}=${payload}.${signature.slice(0, -2)}AA`)).status, 401);
    assert.equal((await getSession(context.baseUrl, "admin_session=" + token)).status, 401);
    assert.equal((await getSession(context.baseUrl)).status, 401);

    currentTime += STUDENT_SESSION_TTL_SECONDS * 1000;
    assert.equal((await getSession(context.baseUrl, cookie)).status, 401);
});

test("a cookie signed with another secret is rejected", async t => {
    const records = await makeRecords();
    const first = await startTestServer({ records });
    const cookie = cookieFrom(await login(first.baseUrl, { registrationNumber: "GLT-001", accessCode: "ABC234" }));
    await first.close();

    const second = await startTestServer({ records, env: { STUDENT_SESSION_SECRET: "a-different-student-secret-0123456789abcdef" } });
    t.after(second.close);
    assert.equal((await getSession(second.baseUrl, cookie)).status, 401);
});

test("sign-out clears the cookie", async t => {
    const context = await startTestServer({ records: await makeRecords() });
    t.after(context.close);

    const response = await fetch(`${context.baseUrl}/student/logout`, { method: "POST", headers: { Origin: context.baseUrl } });
    assert.equal(response.status, 200);
    const setCookie = response.headers.get("set-cookie");
    assert.match(setCookie, new RegExp(`^${STUDENT_SESSION_COOKIE}=;`));
    assert.match(setCookie, /Max-Age=0/);
});

test("requireStudent identifies the student from the session and checks origin on writes", async t => {
    const context = await startTestServer({ records: await makeRecords() });
    t.after(context.close);

    assert.equal((await fetch(`${context.baseUrl}/student-only`)).status, 401);
    const cookie = cookieFrom(await login(context.baseUrl, { registrationNumber: "GLT-002", accessCode: "XYZ789" }));

    const read = await fetch(`${context.baseUrl}/student-only`, { headers: { Cookie: cookie } });
    assert.equal(read.status, 200);
    assert.equal((await read.json()).student.registrationNumber, "GLT-002");

    const crossOrigin = await fetch(`${context.baseUrl}/student-only`, {
        method: "POST",
        headers: { Cookie: cookie, Origin: "https://evil.example" }
    });
    assert.equal(crossOrigin.status, 403);
    const sameOrigin = await fetch(`${context.baseUrl}/student-only`, {
        method: "POST",
        headers: { Cookie: cookie, Origin: context.baseUrl }
    });
    assert.equal(sameOrigin.status, 200);
});
