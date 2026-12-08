// Works out which student a request is acting for, for results and assignment submissions.
//
//  - Signed in:            always the signed-in student's roster name (whatever name was typed).
//  - Login mode "required": a sign-in is needed.
//  - Login mode "optional": a typed name is accepted only if it does NOT belong to a student on the
//                           roster, so nobody can view or change a registered student's work by name.
//  - Login mode "off":      the typed name is used, as before.

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const SIGN_IN_MESSAGE = "Please sign in with your registration number and access code first.";
const ROSTER_NAME_MESSAGE = "This name belongs to a registered student. Please sign in with your registration number and access code first.";

function createStudentIdentity({ Student, studentAuth, normalizeStudentKey }) {
    async function isRosterName(studentKey) {
        const words = studentKey.split(" ").filter(Boolean).map(escapeRegExp);
        if (!words.length) return false;
        const pattern = new RegExp(`^\\s*${words.join("\\s+")}\\s*$`, "i");
        return Boolean(await Student.exists({ fullName: pattern }));
    }

    /**
     * Resolve the acting student. Returns
     *   { ok: true, studentKey, studentName, signedIn }  or
     *   { ok: false, status, message }.
     * Throws only if a database lookup fails.
     */
    async function resolve(req, typedName) {
        const signedIn = await studentAuth.currentStudent(req);
        if (signedIn) {
            return { ok: true, studentKey: normalizeStudentKey(signedIn.fullName), studentName: signedIn.fullName, signedIn: true };
        }

        const mode = studentAuth.loginMode();
        if (mode === "required") return { ok: false, status: 401, message: SIGN_IN_MESSAGE };

        const studentName = typeof typedName === "string" ? typedName.trim() : "";
        const studentKey = normalizeStudentKey(studentName);
        if (!studentKey || studentKey.length > 200) {
            return { ok: false, status: 400, message: "Enter the student's name." };
        }
        if (mode === "optional" && await isRosterName(studentKey)) {
            return { ok: false, status: 401, message: ROSTER_NAME_MESSAGE };
        }
        return { ok: true, studentKey, studentName, signedIn: false };
    }

    return { resolve, isRosterName };
}

module.exports = { createStudentIdentity, SIGN_IN_MESSAGE, ROSTER_NAME_MESSAGE };
