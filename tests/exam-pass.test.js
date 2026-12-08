const test = require("node:test");
const assert = require("node:assert/strict");
const {
    EXAM_PASS_COOKIE,
    createPassToken,
    hashPassToken,
    passCookieHeader,
    loadExamPass,
    decideAttemptStart
} = require("../exam-pass");

const request = { studentKey: "ada obi", subject: "Physics", topic: "Friction" };
const attempt = (overrides = {}) => ({ attemptId: "a1", studentKey: "ada obi", subject: "Physics", topic: "Friction", status: "active", ...overrides });

test("pass tokens are random, hashed, and expire after 12 hours", () => {
    const first = createPassToken(0);
    const second = createPassToken(0);
    assert.notEqual(first.token, second.token);
    assert.match(first.token, /^[A-Za-z0-9_-]{43}$/);
    assert.equal(first.passHash, hashPassToken(first.token));
    assert.notEqual(first.passHash, first.token);
    assert.equal(first.passExpiresAt.getTime(), 12 * 60 * 60 * 1000);
});

test("pass cookie is HttpOnly and Secure only on HTTPS", () => {
    assert.match(passCookieHeader("tok", true), new RegExp(`^${EXAM_PASS_COOKIE}=tok; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200; Secure$`));
    assert.doesNotMatch(passCookieHeader("tok", false), /Secure/);
});

test("loadExamPass looks up only a well-formed, unexpired, used pass", async () => {
    const { token, passHash } = createPassToken();
    const queries = [];
    const Pin = { async findOne(filter) { queries.push(filter); return { _id: "p1" }; } };

    assert.equal(await loadExamPass({ headers: {} }, Pin), null);
    assert.equal(await loadExamPass({ headers: { cookie: `${EXAM_PASS_COOKIE}=not-a-token` } }, Pin), null);
    assert.equal(queries.length, 0);

    const pin = await loadExamPass({ headers: { cookie: `other=1; ${EXAM_PASS_COOKIE}=${token}` } }, Pin, 1000);
    assert.deepEqual(pin, { _id: "p1" });
    assert.equal(queries[0].passHash, passHash);
    assert.equal(queries[0].used, true);
    assert.equal(queries[0].passExpiresAt.$gt.getTime(), 1000);
});

test("a fresh pass with no exam in progress starts a new attempt", () => {
    assert.deepEqual(decideAttemptStart({ pin: {}, request, signedInKey: null }), { action: "create" });
});

test("the same pass reopens its own attempt, active or finished", () => {
    for (const status of ["active", "submitted"]) {
        const linked = attempt({ status });
        assert.deepEqual(
            decideAttemptStart({ pin: { attemptId: "a1" }, linkedAttempt: linked, request, signedInKey: null }),
            { action: "resume", attempt: linked }
        );
    }
});

test("a used pass cannot start a different exam", () => {
    const decision = decideAttemptStart({ pin: { attemptId: "a1" }, linkedAttempt: attempt({ topic: "Elasticity" }), request, signedInKey: null });
    assert.equal(decision.action, "reject");
    assert.equal(decision.status, 409);
});

test("someone else's exam in progress cannot be taken over by typing the same name", () => {
    const decision = decideAttemptStart({ pin: {}, activeAttempt: attempt(), request, signedInKey: null });
    assert.equal(decision.action, "reject");
    assert.match(decision.message, /another device/);
});

test("the same signed-in student may continue their exam on another computer", () => {
    const active = attempt();
    assert.deepEqual(
        decideAttemptStart({ pin: {}, activeAttempt: active, request, signedInKey: "ada obi" }),
        { action: "resume", attempt: active }
    );
    const other = decideAttemptStart({ pin: {}, activeAttempt: active, request, signedInKey: "someone else" });
    assert.equal(other.action, "reject");
});
