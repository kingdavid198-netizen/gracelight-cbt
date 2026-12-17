const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { once } = require("node:events");
const {
    createAdminAuth,
    hashPassword,
    SESSION_TTL_SECONDS
} = require("../admin-auth");

async function startTestServer({ env, now, logger, loginAttemptLimit, store, sendResetEmail } = {}) {
    const app = express();
    app.set("trust proxy", 1);
    app.use(express.json());

    const auth = createAdminAuth({ env, now, logger, loginAttemptLimit, store, sendResetEmail });
    app.post("/admin/login", auth.login);
    app.post("/admin/password", auth.requireAdmin, auth.changePassword);
    app.post("/admin/password/forgot", auth.forgotPassword);
    app.post("/admin/password/reset", auth.resetPassword);
    app.post("/admin/logout", auth.logout);
    app.get("/admin/session", auth.requireAdmin, auth.session);
    app.get("/get-pin", auth.requireAdmin, (req, res) => res.json({ pins: [] }));
    app.get("/protected", auth.requireAdmin, (req, res) => res.json({ success: true }));
    app.post("/protected", auth.requireAdmin, (req, res) => res.json({ success: true }));
    app.patch("/protected", auth.requireAdmin, (req, res) => res.json({ success: true }));

    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}`;

    return {
        server,
        baseUrl,
        close: () => new Promise(resolve => {
            server.close(resolve);
            server.closeAllConnections();
        })
    };
}

async function postJson(baseUrl, path, body, extraHeaders = {}) {
    return fetch(`${baseUrl}${path}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Origin: baseUrl,
            ...extraHeaders
        },
        body: JSON.stringify(body)
    });
}

function sessionCookie(response) {
    const setCookie = response.headers.get("set-cookie");
    assert.ok(setCookie, "successful login should set a session cookie");
    return setCookie.split(";")[0];
}

test("GET /get-pin requires a valid admin session", async t => {
    const env = {
        ADMIN_PASSWORD_HASH: await hashPassword("test-password-only"),
        SESSION_SECRET: "test-session-secret-with-sufficient-length"
    };
    const context = await startTestServer({ env });
    t.after(context.close);

    let response = await fetch(`${context.baseUrl}/get-pin`);
    assert.equal(response.status, 401);

    const login = await postJson(context.baseUrl, "/admin/login", { password: "test-password-only" });
    assert.equal(login.status, 200);
    const cookie = sessionCookie(login);

    response = await fetch(`${context.baseUrl}/get-pin`, { headers: { Cookie: cookie } });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { pins: [] });
});

test("requireAdmin rejects missing, tampered, and expired sessions and accepts a valid one", async t => {
    const now = { value: 1_800_000_000_000 };
    const env = {
        ADMIN_PASSWORD_HASH: await hashPassword("test-password-only"),
        SESSION_SECRET: "test-session-secret-with-sufficient-length",
        NODE_ENV: "production"
    };
    const context = await startTestServer({ env, now: () => now.value });
    t.after(context.close);

    let response = await fetch(`${context.baseUrl}/protected`);
    assert.equal(response.status, 401);

    response = await postJson(context.baseUrl, "/admin/login", { password: "test-password-only" });
    assert.equal(response.status, 200);
    const cookie = sessionCookie(response);
    const setCookie = response.headers.get("set-cookie");
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Strict/i);
    assert.match(setCookie, /Secure/i);
    assert.match(setCookie, /Path=\//i);
    assert.match(setCookie, new RegExp(`Max-Age=${SESSION_TTL_SECONDS}`));

    response = await fetch(`${context.baseUrl}/protected`, { headers: { Cookie: cookie } });
    assert.equal(response.status, 200);

    const [cookieName, token] = cookie.split("=");
    const separator = token.indexOf(".");
    const signatureStart = separator + 1;
    const changedCharacter = token[signatureStart] === "A" ? "B" : "A";
    const tamperedToken = `${token.slice(0, signatureStart)}${changedCharacter}${token.slice(signatureStart + 1)}`;
    response = await fetch(`${context.baseUrl}/protected`, {
        headers: { Cookie: `${cookieName}=${tamperedToken}` }
    });
    assert.equal(response.status, 401);

    now.value += (SESSION_TTL_SECONDS + 1) * 1000;
    response = await fetch(`${context.baseUrl}/admin/session`, { headers: { Cookie: cookie } });
    assert.equal(response.status, 401);

    response = await postJson(context.baseUrl, "/admin/logout", {}, { Cookie: cookie });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("set-cookie"), /Max-Age=0/i);
});

test("admin login rate-limits repeated failures by IP", async t => {
    const context = await startTestServer({
        env: {
            ADMIN_PASSWORD_HASH: await hashPassword("correct-test-password"),
            SESSION_SECRET: "test-session-secret"
        },
        loginAttemptLimit: 3
    });
    t.after(context.close);

    for (let attempt = 0; attempt < 3; attempt++) {
        const response = await postJson(context.baseUrl, "/admin/login", { password: "wrong-password" });
        assert.equal(response.status, 401);
    }
    const limited = await postJson(context.baseUrl, "/admin/login", { password: "wrong-password" });
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get("retry-after")) > 0);
});

test("admin login fails closed when either required environment variable is missing", async t => {
    const loggedMessages = [];
    for (const env of [
        { SESSION_SECRET: "test-session-secret" },
        { ADMIN_PASSWORD_HASH: await hashPassword("test-password-only") }
    ]) {
        const context = await startTestServer({
            env,
            logger: { error: message => loggedMessages.push(message) }
        });
        t.after(context.close);

        const response = await postJson(context.baseUrl, "/admin/login", { password: "anything" });
        assert.equal(response.status, 503);
        const body = await response.json();
        assert.equal(body.success, false);

        const protectedResponse = await fetch(`${context.baseUrl}/protected`);
        assert.equal(protectedResponse.status, 401);
    }
    assert.equal(loggedMessages.length, 2);
    assert.ok(loggedMessages.every(message => message.includes("environment variable")));
});

test("protected mutations require a same-origin request", async t => {
    const context = await startTestServer({
        env: {
            ADMIN_PASSWORD_HASH: await hashPassword("test-password-only"),
            SESSION_SECRET: "test-session-secret"
        }
    });
    t.after(context.close);

    const login = await postJson(context.baseUrl, "/admin/login", { password: "test-password-only" });
    const cookie = sessionCookie(login);
    const response = await postJson(context.baseUrl, "/protected", {}, { Origin: "https://attacker.example", Cookie: cookie });
    assert.equal(response.status, 403);

    const sameOriginPatch = await fetch(`${context.baseUrl}/protected`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            Origin: context.baseUrl,
            Cookie: cookie
        },
        body: JSON.stringify({})
    });
    assert.equal(sameOriginPatch.status, 200);

    const crossOriginPatch = await fetch(`${context.baseUrl}/protected`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            Origin: "https://attacker.example",
            Cookie: cookie
        },
        body: JSON.stringify({})
    });
    assert.equal(crossOriginPatch.status, 403);
});

// In-memory stand-in for the MongoDB store in admin-credentials.js.
function memoryStore() {
    const state = { passwordHash: null, passwordVersion: 0, resetTokenHash: null, resetTokenExpiresAt: null, resetRequestedAt: null };
    return {
        state,
        async load() { return { passwordHash: state.passwordHash, passwordVersion: state.passwordVersion }; },
        async setPassword(hash) {
            state.passwordHash = hash;
            state.passwordVersion += 1;
            state.resetTokenHash = null;
            return state.passwordVersion;
        },
        async saveResetToken(tokenHash, expiresAt, nowMs) {
            if (state.resetRequestedAt && nowMs - state.resetRequestedAt < 120000) return false;
            Object.assign(state, { resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt.getTime(), resetRequestedAt: nowMs });
            return true;
        },
        async resetWithToken(tokenHash, hash, nowMs) {
            if (!state.resetTokenHash || state.resetTokenHash !== tokenHash || state.resetTokenExpiresAt <= nowMs) return null;
            state.passwordHash = hash;
            state.passwordVersion += 1;
            state.resetTokenHash = null;
            return state.passwordVersion;
        }
    };
}

const quietLogger = { info() {}, error() {}, warn() {} };

test("changing the password works, ends old sessions, and needs the current password", async t => {
    const env = {
        ADMIN_PASSWORD_HASH: await hashPassword("original-password"),
        SESSION_SECRET: "test-session-secret-with-sufficient-length"
    };
    const store = memoryStore();
    const context = await startTestServer({ env, store, logger: quietLogger });
    t.after(context.close);

    const otherDevice = sessionCookie(await postJson(context.baseUrl, "/admin/login", { password: "original-password" }));
    const thisDevice = sessionCookie(await postJson(context.baseUrl, "/admin/login", { password: "original-password" }));

    let response = await postJson(context.baseUrl, "/admin/password", { currentPassword: "wrong", newPassword: "brand-new-password" }, { Cookie: thisDevice });
    assert.equal(response.status, 400);
    response = await postJson(context.baseUrl, "/admin/password", { currentPassword: "original-password", newPassword: "short" }, { Cookie: thisDevice });
    assert.equal(response.status, 400);

    response = await postJson(context.baseUrl, "/admin/password", { currentPassword: "original-password", newPassword: "brand-new-password" }, { Cookie: thisDevice });
    assert.equal(response.status, 200);
    const renewed = sessionCookie(response);

    // This device got a fresh session; the other device is signed out.
    assert.equal((await fetch(`${context.baseUrl}/protected`, { headers: { Cookie: renewed } })).status, 200);
    assert.equal((await fetch(`${context.baseUrl}/protected`, { headers: { Cookie: otherDevice } })).status, 401);

    assert.equal((await postJson(context.baseUrl, "/admin/login", { password: "original-password" })).status, 401);
    assert.equal((await postJson(context.baseUrl, "/admin/login", { password: "brand-new-password" })).status, 200);
});

test("forgot password emails a one-time link to the recovery address only", async t => {
    const now = { value: 1_800_000_000_000 };
    const env = {
        ADMIN_PASSWORD_HASH: await hashPassword("original-password"),
        SESSION_SECRET: "test-session-secret-with-sufficient-length",
        ADMIN_RECOVERY_EMAIL: "centre@example.com",
        PUBLIC_BASE_URL: "https://cbt.example.com/"
    };
    const sent = [];
    const store = memoryStore();
    const context = await startTestServer({
        env,
        now: () => now.value,
        store,
        logger: quietLogger,
        sendResetEmail: async email => { sent.push(email); }
    });
    t.after(context.close);

    let response = await postJson(context.baseUrl, "/admin/password/forgot", { email: "attacker@example.com" });
    assert.equal(response.status, 200);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, "centre@example.com");
    assert.match(sent[0].link, /^https:\/\/cbt\.example\.com\/admin-reset\.html#token=[A-Za-z0-9_-]{40,}$/);
    const token = sent[0].link.split("#token=")[1];

    // A second request moments later does not send another email.
    response = await postJson(context.baseUrl, "/admin/password/forgot", {});
    assert.equal(response.status, 200);
    assert.equal(sent.length, 1);

    response = await postJson(context.baseUrl, "/admin/password/reset", { token: "x".repeat(43), newPassword: "reset-password-123" });
    assert.equal(response.status, 400);

    response = await postJson(context.baseUrl, "/admin/password/reset", { token, newPassword: "reset-password-123" });
    assert.equal(response.status, 200);
    assert.equal((await postJson(context.baseUrl, "/admin/login", { password: "reset-password-123" })).status, 200);
    assert.equal((await postJson(context.baseUrl, "/admin/login", { password: "original-password" })).status, 401);

    // The link works only once.
    response = await postJson(context.baseUrl, "/admin/password/reset", { token, newPassword: "another-password-1" });
    assert.equal(response.status, 400);
});

test("reset links expire after 30 minutes", async t => {
    const now = { value: 1_800_000_000_000 };
    const sent = [];
    const context = await startTestServer({
        env: {
            ADMIN_PASSWORD_HASH: await hashPassword("original-password"),
            SESSION_SECRET: "test-session-secret-with-sufficient-length",
            ADMIN_RECOVERY_EMAIL: "centre@example.com",
            PUBLIC_BASE_URL: "https://cbt.example.com"
        },
        now: () => now.value,
        store: memoryStore(),
        logger: quietLogger,
        sendResetEmail: async email => { sent.push(email); }
    });
    t.after(context.close);

    await postJson(context.baseUrl, "/admin/password/forgot", {});
    const token = sent[0].link.split("#token=")[1];
    now.value += 31 * 60 * 1000;
    const response = await postJson(context.baseUrl, "/admin/password/reset", { token, newPassword: "too-late-password" });
    assert.equal(response.status, 400);
});
