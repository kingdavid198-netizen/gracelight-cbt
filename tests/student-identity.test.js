const test = require("node:test");
const assert = require("node:assert/strict");
const { createStudentIdentity, ROSTER_NAME_MESSAGE, SIGN_IN_MESSAGE } = require("../student-identity");

const normalizeStudentKey = value => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
const roster = ["Ada  Obi", "Tunde Bakare"];

function setup({ mode = "optional", signedIn = null } = {}) {
    const Student = {
        async exists(filter) {
            return roster.some(name => filter.fullName.test(name)) ? { _id: "s1" } : null;
        }
    };
    const studentAuth = { loginMode: () => mode, currentStudent: async () => signedIn };
    return createStudentIdentity({ Student, studentAuth, normalizeStudentKey });
}

test("a signed-in student always acts as themselves, whatever name was typed", async () => {
    const identity = setup({ mode: "optional", signedIn: { fullName: "Ada Obi" } });
    assert.deepEqual(await identity.resolve({}, "Tunde Bakare"),
        { ok: true, studentKey: "ada obi", studentName: "Ada Obi", signedIn: true });
});

test("required mode needs a sign-in", async () => {
    const result = await setup({ mode: "required" }).resolve({}, "Someone");
    assert.deepEqual(result, { ok: false, status: 401, message: SIGN_IN_MESSAGE });
});

test("optional mode refuses roster names typed without signing in (case and spacing ignored)", async () => {
    const identity = setup({ mode: "optional" });
    for (const typed of ["ada obi", "  ADA   OBI ", "Tunde Bakare"]) {
        assert.deepEqual(await identity.resolve({}, typed), { ok: false, status: 401, message: ROSTER_NAME_MESSAGE });
    }
});

test("optional mode accepts names that are not on the roster", async () => {
    assert.deepEqual(await setup({ mode: "optional" }).resolve({}, " Walk-in  Candidate "),
        { ok: true, studentKey: "walk-in candidate", studentName: "Walk-in  Candidate", signedIn: false });
});

test("roster matching is exact and safe with special characters", async () => {
    const identity = setup({ mode: "optional" });
    assert.equal((await identity.resolve({}, "Ada")).ok, true);
    assert.equal((await identity.resolve({}, "Ada Obi Junior")).ok, true);
    assert.equal((await identity.resolve({}, "A.a O.i")).ok, true);
    assert.equal((await identity.resolve({}, ".*")).ok, true);
});

test("off mode uses the typed name as before", async () => {
    assert.equal((await setup({ mode: "off" }).resolve({}, "Ada Obi")).ok, true);
});

test("an empty name is rejected", async () => {
    assert.equal((await setup({ mode: "off" }).resolve({}, "   ")).status, 400);
});
