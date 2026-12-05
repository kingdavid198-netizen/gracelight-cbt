const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const { once } = require("node:events");
const XLSX = require("xlsx");
const {
    createAdminAuth,
    hashPassword,
    verifyPassword
} = require("../admin-auth");
const { normalizeRegistrationNumber } = require("../Student");
const {
    CODE_ALPHABET,
    generateAccessCode,
    prepareRosterRows,
    registerStudentAdminRoutes
} = require("../student-admin");

const INLINE_STRING_XLSX_FIXTURE = fs.readFileSync(path.join(__dirname, "fixtures", "inline-string-roster.xlsx"));
const ADMIN_ENV = {
    SESSION_SECRET: "student-admin-test-session-secret"
};
const TEST_ADMIN_PASSWORD = "student-admin-test-password";

function makeStudentModel(records = []) {
    let nextId = 1;
    function matches(student, filters) {
        if (filters.class && student.class !== filters.class) return false;
        if (typeof filters.registrationNumber === "string" &&
            student.registrationNumber !== filters.registrationNumber) return false;
        if (filters.registrationNumber && filters.registrationNumber.$in &&
            !filters.registrationNumber.$in.includes(student.registrationNumber)) return false;
        if (filters.$or) {
            const matchesSearch = filters.$or.some(filter => {
                const expression = filter.fullName?.$regex || filter.registrationNumber?.$regex;
                const pattern = new RegExp(expression, "i");
                return pattern.test(student.fullName) || pattern.test(student.registrationNumber);
            });
            if (!matchesSearch) return false;
        }
        return true;
    }

    class FakeQuery {
        constructor(value) { this.value = value; }
        select() { return this; }
        sort() { return this; }
        skip(count) {
            if (Array.isArray(this.value)) this.value = this.value.slice(count);
            return this;
        }
        limit(count) {
            if (Array.isArray(this.value)) this.value = this.value.slice(0, count);
            return this;
        }
        lean() { return Promise.resolve(this.value); }
        then(resolve, reject) { return Promise.resolve(this.value).then(resolve, reject); }
    }

    class FakeStudent {
        constructor(data) {
            Object.assign(this, data);
            this._id = this._id || `fake-student-${nextId++}`;
            this.createdAt = this.createdAt || new Date();
            this.updatedAt = this.updatedAt || this.createdAt;
        }

        async save() {
            if (records.some(student => student.registrationNumber === this.registrationNumber)) {
                const error = new Error("duplicate registration number");
                error.code = 11000;
                throw error;
            }
            records.push(this);
            return this;
        }

        static find(filters = {}) {
            return new FakeQuery(records.filter(student => matches(student, filters)));
        }

        static countDocuments(filters = {}) {
            return Promise.resolve(records.filter(student => matches(student, filters)).length);
        }

        static async findOneAndUpdate(filters, update) {
            const student = records.find(record => matches(record, filters));
            if (!student) return null;
            Object.assign(student, update.$set);
            return student;
        }

        static findById(id) {
            const student = records.find(record => String(record._id) === String(id));
            return new FakeQuery(student || null);
        }

        static async deleteOne(filters) {
            const index = records.findIndex(record =>
                String(record._id) === String(filters._id) &&
                (filters.registrationNumber === undefined || record.registrationNumber === filters.registrationNumber));
            if (index < 0) return { deletedCount: 0 };
            records.splice(index, 1);
            return { deletedCount: 1 };
        }

        static findByIdAndUpdate(id, update) {
            const student = records.find(record => String(record._id) === String(id));
            if (student) Object.assign(student, update.$set);
            return new FakeQuery(student || null);
        }
    }

    return FakeStudent;
}

async function startTestServer({ records = [], Student: providedStudent } = {}) {
    const app = express();
    app.use(express.json());
    const adminAuth = createAdminAuth({
        env: {
            ...ADMIN_ENV,
            ADMIN_PASSWORD_HASH: await hashPassword(TEST_ADMIN_PASSWORD)
        }
    });

    const Student = providedStudent || {
        find(filters) {
            let selectedRecords = records.slice();
            if (filters.class) {
                selectedRecords = selectedRecords.filter(student => student.class === filters.class);
            }
            if (filters.$or) {
                const patterns = filters.$or.map(filter => new RegExp(filter.fullName?.$regex || filter.registrationNumber.$regex, "i"));
                selectedRecords = selectedRecords.filter(student =>
                    patterns.some(pattern => pattern.test(student.fullName) || pattern.test(student.registrationNumber))
                );
            }
            const query = {
                select() { return this; },
                sort() { return this; },
                skip(count) {
                    selectedRecords = selectedRecords.slice(count);
                    return this;
                },
                limit(count) {
                    selectedRecords = selectedRecords.slice(0, count);
                    return this;
                },
                lean() { return Promise.resolve(selectedRecords); }
            };
            return query;
        },
        countDocuments() { return Promise.resolve(records.length); }
    };

    registerStudentAdminRoutes(app, { Student, adminAuth, logger: { error() {} } });
    app.post("/admin/login", adminAuth.login);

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
        }),
        Student
    };
}

async function loginAsAdmin(baseUrl) {
    const response = await fetch(`${baseUrl}/admin/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Origin: baseUrl
        },
        body: JSON.stringify({ password: TEST_ADMIN_PASSWORD })
    });
    assert.equal(response.status, 200);
    return response.headers.get("set-cookie").split(";")[0];
}

async function postRoster(context, cookie, filename, buffer) {
    const formData = new FormData();
    formData.append("file", new Blob([buffer]), filename);
    return fetch(`${context.baseUrl}/admin/students/import`, {
        method: "POST",
        headers: { Cookie: cookie, Origin: context.baseUrl },
        body: formData
    });
}

async function assertRosterImport(t, filename, buffer, expectedStudent) {
    const records = [];
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);
    const response = await postRoster(context, cookie, filename, buffer);
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.report.created, 1);
    assert.equal(result.report.skipped, 0);
    assert.equal(result.codes[0].registrationNumber, expectedStudent.registrationNumber);
    assert.equal(result.codes[0].fullName, expectedStudent.fullName);
    assert.equal(result.codes[0].class, expectedStudent.class);
}

test("registration numbers normalize consistently and preserve leading zeroes", () => {
    assert.equal(normalizeRegistrationNumber("  ab  00123 "), "AB 00123");
    assert.equal(normalizeRegistrationNumber("00123"), "00123");
    assert.equal(normalizeRegistrationNumber({ value: "invalid" }), "");
});

test("duplicate registration rows are all reported and skipped", () => {
    const result = prepareRosterRows([
        { rowNumber: 2, registrationNumber: "A-001", fullName: "Ada Student", class: "Year 1" },
        { rowNumber: 3, registrationNumber: " a-001 ", fullName: "Another Name", class: "Year 2" },
        { rowNumber: 4, registrationNumber: "B-002", fullName: "  ", class: "Year 1" },
        { rowNumber: 5, registrationNumber: "", fullName: "Missing ID", class: "Year 1" },
        { rowNumber: 6, registrationNumber: "C-003", fullName: "Valid Student", class: "" }
    ]);

    assert.deepEqual(result.rows.map(row => row.row), [6]);
    assert.deepEqual(result.duplicates, [{ registrationNumber: "A-001", rows: [2, 3] }]);
    assert.equal(result.emptyNameRows.length, 1);
    assert.equal(result.invalidRows.length, 1);
    assert.equal(result.skipped, 4);
});

test("roster import accepts XLSX generated by the xlsx library", async t => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
        ["registrationNumber", "fullName", "class"],
        ["LIB-001", "Library Workbook Student", "Year 1"]
    ]), "Students");
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    await assertRosterImport(t, "library-roster.xlsx", buffer, {
        registrationNumber: "LIB-001",
        fullName: "Library Workbook Student",
        class: "Year 1"
    });
});

test("roster import preserves displayed leading zeroes in formatted numeric IDs", async t => {
    const sheet = XLSX.utils.aoa_to_sheet([
        ["registrationNumber", "fullName", "class"],
        [123, "Formatted ID Student", "Year 1"]
    ]);
    sheet.A2.z = "00000";
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Students");
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    await assertRosterImport(t, "formatted-id-roster.xlsx", buffer, {
        registrationNumber: "00123",
        fullName: "Formatted ID Student",
        class: "Year 1"
    });
});

test("roster import accepts XLSX cells stored as inline strings", async t => {
    const buffer = INLINE_STRING_XLSX_FIXTURE;
    const records = [];
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);
    const response = await postRoster(context, cookie, "inline-string-roster.xlsx", buffer);
    assert.equal(response.status, 200);
    const result = await response.json();

    assert.equal(result.report.created, 3);
    assert.equal(result.report.skipped, 1);
    assert.deepEqual(result.report.invalid, [{ row: 5, reason: "empty_name" }]);
    assert.deepEqual(result.codes.map(student => student.registrationNumber), ["NX-101", "NX-102", "NX-103"]);
    assert.equal(result.codes.find(student => student.registrationNumber === "NX-103").fullName, "=1+1");
});

test("roster import finds headers after a cover sheet or introductory row", async t => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
        ["Roster export generated for administration"]
    ]), "Summary");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
        ["Student List"],
        [],
        [" Registration Number ", " Full Name ", " Class "],
        ["MULTI-001", "Multi-sheet Student", "Year 1"]
    ]), "Roster");
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    await assertRosterImport(t, "multi-sheet-roster.xlsx", buffer, {
        registrationNumber: "MULTI-001",
        fullName: "Multi-sheet Student",
        class: "Year 1"
    });
});

test("roster import accepts a UTF-8 BOM in a CSV header", async t => {
    const buffer = Buffer.from(
        "\uFEFFregistrationNumber,fullName,class\r\nBOM-001,BOM Student,Year 1\r\n",
        "utf8"
    );
    await assertRosterImport(t, "bom-roster.csv", buffer, {
        registrationNumber: "BOM-001",
        fullName: "BOM Student",
        class: "Year 1"
    });
});

test("roster import normalizes header case and surrounding/internal spaces", async t => {
    const buffer = Buffer.from(
        " Registration Number , FULL NAME , Class \r\nSPACES-001,Spaced Header Student,Year 1\r\n",
        "utf8"
    );
    await assertRosterImport(t, "spaced-headers.csv", buffer, {
        registrationNumber: "SPACES-001",
        fullName: "Spaced Header Student",
        class: "Year 1"
    });
});

test("roster import preserves formula-prefixed CSV text and reports blank names accurately", async t => {
    const records = [];
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);
    const buffer = Buffer.from(
        "registrationNumber,fullName,class\r\nGLT-005,=1+1,+SUM(A1)\r\nGLT-006,,Year 2\r\n",
        "utf8"
    );
    const response = await postRoster(context, cookie, "formula-text.csv", buffer);
    assert.equal(response.status, 200);
    const result = await response.json();

    assert.equal(result.report.created, 1);
    assert.deepEqual(result.report.invalid, [{ row: 3, reason: "empty_name" }]);
    assert.equal(result.codes[0].registrationNumber, "GLT-005");
    assert.equal(result.codes[0].fullName, "=1+1");
    assert.equal(result.codes[0].class, "+SUM(A1)");
});

const realExcelRosterPath = process.env.REAL_EXCEL_ROSTER_PATH;
test("roster import accepts a workbook saved by Microsoft Excel", {
    skip: !realExcelRosterPath
}, async t => {
    const buffer = fs.readFileSync(realExcelRosterPath);
    await assertRosterImport(t, "microsoft-excel-roster.xlsx", buffer, {
        registrationNumber: "EXCEL-001",
        fullName: "Microsoft Excel Student",
        class: "Year 1"
    });
});

test("generated access codes use six characters from the unambiguous alphabet", () => {
    const code = generateAccessCode();
    assert.equal(code.length, 6);
    assert.ok([...code].every(character => CODE_ALPHABET.includes(character)));
    assert.equal(CODE_ALPHABET.length, 31);
    assert.doesNotMatch(code, /[01OIL]/);
});

test("generated code scrypt hashes verify without storing the plain code", async () => {
    const code = generateAccessCode();
    const hash = await hashPassword(code);
    assert.match(hash, /^scrypt\$/);
    assert.equal(await verifyPassword(code, hash), true);
    assert.equal(await verifyPassword("not-the-code", hash), false);
    assert.notEqual(hash, code);
});

test("student list response never includes hash or plain-code fields", async t => {
    const record = {
        _id: "507f1f77bcf86cd799439011",
        registrationNumber: "A-001",
        fullName: "Ada Student",
        class: "Year 1",
        active: true,
        accessCodeHash: "private-hash-test-value",
        plainCode: "private-plain-code-test-value",
        accessCodeUpdatedAt: new Date("2026-01-01T00:00:00.000Z")
    };
    const context = await startTestServer({ records: [record] });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);

    const response = await fetch(`${context.baseUrl}/admin/students`, {
        headers: { Cookie: cookie }
    });
    assert.equal(response.status, 200);
    const responseText = await response.text();
    assert.doesNotMatch(responseText, /accessCodeHash|private-hash-test-value|private-plain-code-test-value|plainCode/);
    const result = JSON.parse(responseText);
    assert.equal(result.students[0].registrationNumber, "A-001");
    assert.equal(result.pagination.total, 1);
});

test("roster import skips every duplicate and preserves existing access codes", async t => {
    const records = [{
        _id: "507f1f77bcf86cd799439011",
        registrationNumber: "OLD-001",
        fullName: "Old Name",
        class: "Old Class",
        active: false,
        accessCodeHash: "existing-hash"
    }];
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);
    const sheet = XLSX.utils.aoa_to_sheet([
        ["registrationNumber", "fullName", "class"],
        ["NEW-001", "New Student", "Class 1"],
        ["OLD-001", "Updated Student", "Class 2"],
        ["DUP-001", "Duplicate One", "Class 1"],
        [" dup-001 ", "Duplicate Two", "Class 2"],
        ["EMPTY-001", "   ", "Class 1"],
        ["", "Missing Registration", "Class 1"]
    ]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Students");
    const file = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    const formData = new FormData();
    formData.append("file", new Blob([file]), "roster.xlsx");

    const response = await fetch(`${context.baseUrl}/admin/students/import`, {
        method: "POST",
        headers: { Cookie: cookie, Origin: context.baseUrl },
        body: formData
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/i);
    const result = await response.json();

    assert.equal(result.report.created, 1);
    assert.equal(result.report.updated, 1);
    assert.equal(result.report.skipped, 4);
    assert.deepEqual(result.report.duplicates, [{ registrationNumber: "DUP-001", rows: [4, 5] }]);
    assert.equal(result.codes.length, 1);
    assert.equal(records.find(student => student.registrationNumber === "OLD-001").accessCodeHash, "existing-hash");
    const createdStudent = records.find(student => student.registrationNumber === "NEW-001");
    assert.equal(await verifyPassword(result.codes[0].code, createdStudent.accessCodeHash), true);
    assert.equal(Object.prototype.hasOwnProperty.call(createdStudent, "code"), false);
});

test("reset-code returns a new code once and stores only its hash", async t => {
    const oldHash = await hashPassword("OLD-CODE");
    const records = [{
        _id: "507f1f77bcf86cd799439011",
        registrationNumber: "A-001",
        fullName: "Ada Student",
        class: "Year 1",
        active: true,
        accessCodeHash: oldHash,
        accessCodeUpdatedAt: new Date("2026-01-01T00:00:00.000Z")
    }];
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);

    const response = await fetch(`${context.baseUrl}/admin/students/${records[0]._id}/reset-code`, {
        method: "POST",
        headers: { Cookie: cookie, Origin: context.baseUrl }
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/i);
    const body = await response.json();

    assert.equal(body.code.length, 6);
    assert.ok([...body.code].every(character => CODE_ALPHABET.includes(character)));
    assert.equal(await verifyPassword(body.code, records[0].accessCodeHash), true);
    assert.equal(await verifyPassword("OLD-CODE", records[0].accessCodeHash), false);
    assert.equal(JSON.stringify(body).includes("accessCodeHash"), false);
});

function postNewStudent(context, cookie, body, origin = context.baseUrl) {
    return fetch(`${context.baseUrl}/admin/students`, {
        method: "POST",
        headers: { Cookie: cookie, Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });
}

test("adding one student returns a new code once and stores only its hash", async t => {
    const records = [];
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);

    const response = await postNewStudent(context, cookie, {
        registrationNumber: "  glt-150 ",
        fullName: "  Chioma Okeke ",
        class: " JSS1 "
    });
    assert.equal(response.status, 201);
    assert.match(response.headers.get("cache-control"), /no-store/i);
    const body = await response.json();

    assert.equal(body.success, true);
    assert.equal(body.student.registrationNumber, "GLT-150");
    assert.equal(body.student.fullName, "Chioma Okeke");
    assert.equal(body.student.class, "JSS1");
    assert.equal(body.student.active, true);
    assert.equal(body.code.length, 6);
    assert.ok([...body.code].every(character => CODE_ALPHABET.includes(character)));
    assert.equal(JSON.stringify(body).includes("accessCodeHash"), false);

    assert.equal(records.length, 1);
    assert.equal(await verifyPassword(body.code, records[0].accessCodeHash), true);
    assert.equal(Object.prototype.hasOwnProperty.call(records[0], "code"), false);
    assert.ok(records[0].accessCodeUpdatedAt instanceof Date);
});

test("adding a student whose registration number already exists is refused and keeps the old code", async t => {
    const records = [{
        _id: "507f1f77bcf86cd799439011",
        registrationNumber: "GLT-150",
        fullName: "Existing Student",
        class: "JSS1",
        active: true,
        accessCodeHash: "existing-hash",
        accessCodeUpdatedAt: new Date("2026-01-01T00:00:00.000Z")
    }];
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);

    const response = await postNewStudent(context, cookie, { registrationNumber: "glt-150", fullName: "Someone Else", class: "JSS2" });
    assert.equal(response.status, 409);
    const body = await response.json();
    assert.equal(body.success, false);
    assert.equal(body.code, undefined);
    assert.equal(records.length, 1);
    assert.equal(records[0].fullName, "Existing Student");
    assert.equal(records[0].accessCodeHash, "existing-hash");
});

test("adding a student validates the details", async t => {
    const records = [];
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);

    for (const body of [
        {},
        { registrationNumber: "GLT-151" },
        { registrationNumber: "GLT-151", fullName: "   " },
        { registrationNumber: "   ", fullName: "Valid Name" },
        { registrationNumber: { $ne: "" }, fullName: "Valid Name" },
        { registrationNumber: "GLT-151", fullName: "Valid Name", class: 5 },
        { registrationNumber: "GLT-151", fullName: "Valid Name", active: false },
        { registrationNumber: "GLT-151", fullName: "N".repeat(201) },
        { registrationNumber: "R".repeat(81), fullName: "Valid Name" },
        { registrationNumber: "GLT-151", fullName: "Valid Name", class: "C".repeat(101) }
    ]) {
        const response = await postNewStudent(context, cookie, body);
        assert.equal(response.status, 400, JSON.stringify(body).slice(0, 80));
    }
    assert.equal(records.length, 0);
});

test("adding a student from another origin is refused", async t => {
    const records = [];
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);

    const response = await postNewStudent(context, cookie, { registrationNumber: "GLT-152", fullName: "Valid Name" }, "https://evil.example");
    assert.equal(response.status, 403);
    assert.equal(records.length, 0);
});

function deleteStudentRequest(context, cookie, id, body, origin = context.baseUrl) {
    return fetch(`${context.baseUrl}/admin/students/${id}`, {
        method: "DELETE",
        headers: { Cookie: cookie, Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });
}

function deletableRecords() {
    return [
        {
            _id: "507f1f77bcf86cd799439011",
            registrationNumber: "GLC/2026/0004",
            fullName: "Emmanuel Student",
            class: "SS3",
            active: true,
            accessCodeHash: "hash-one"
        },
        {
            _id: "507f1f77bcf86cd799439012",
            registrationNumber: "GLC/2026/0010",
            fullName: "Mary Student",
            class: "SS3",
            active: true,
            accessCodeHash: "hash-two"
        }
    ];
}

test("deleting a student requires the matching registration number and removes only that student", async t => {
    const records = deletableRecords();
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);

    const wrong = await deleteStudentRequest(context, cookie, records[0]._id, { confirmRegistrationNumber: "GLC/2026/0010" });
    assert.equal(wrong.status, 400);
    assert.equal(records.length, 2);

    const response = await deleteStudentRequest(context, cookie, records[0]._id, { confirmRegistrationNumber: " glc/2026/0004 " });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/i);
    const body = await response.json();
    assert.deepEqual(body.deleted, { registrationNumber: "GLC/2026/0004", fullName: "Emmanuel Student" });
    assert.equal(JSON.stringify(body).includes("hash"), false);
    assert.deepEqual(records.map(student => student.registrationNumber), ["GLC/2026/0010"]);

    const again = await deleteStudentRequest(context, cookie, "507f1f77bcf86cd799439011", { confirmRegistrationNumber: "GLC/2026/0004" });
    assert.equal(again.status, 404);
});

test("a deleted registration number can be added again", async t => {
    const records = deletableRecords();
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);

    assert.equal((await deleteStudentRequest(context, cookie, records[0]._id, { confirmRegistrationNumber: "GLC/2026/0004" })).status, 200);
    const added = await postNewStudent(context, cookie, { registrationNumber: "GLC/2026/0004", fullName: "Emmanuel Okwusi Awajowa", class: "SS3" });
    assert.equal(added.status, 201);
    assert.equal(records.length, 2);
});

test("deleting a student rejects bad requests", async t => {
    const records = deletableRecords();
    const context = await startTestServer({ Student: makeStudentModel(records) });
    t.after(context.close);
    const cookie = await loginAsAdmin(context.baseUrl);

    for (const [id, body] of [
        [records[0]._id, {}],
        [records[0]._id, { confirmRegistrationNumber: { $ne: "" } }],
        [records[0]._id, { confirmRegistrationNumber: "GLC/2026/0004", force: true }],
        ["not-an-id", { confirmRegistrationNumber: "GLC/2026/0004" }]
    ]) {
        const response = await deleteStudentRequest(context, cookie, id, body);
        assert.equal(response.status, 400, JSON.stringify(body));
    }
    const missing = await deleteStudentRequest(context, cookie, "507f1f77bcf86cd799439099", { confirmRegistrationNumber: "GLC/2026/0004" });
    assert.equal(missing.status, 404);

    const crossOrigin = await deleteStudentRequest(context, cookie, records[0]._id, { confirmRegistrationNumber: "GLC/2026/0004" }, "https://evil.example");
    assert.equal(crossOrigin.status, 403);
    assert.equal(records.length, 2);
});

test("every student-admin route rejects requests without an admin cookie", async t => {
    const context = await startTestServer();
    t.after(context.close);
    const studentId = "507f1f77bcf86cd799439011";
    const routes = [
        ["GET", "/admin/students"],
        ["POST", "/admin/students"],
        ["POST", "/admin/students/import"],
        ["PATCH", `/admin/students/${studentId}`],
        ["POST", `/admin/students/${studentId}/reset-code`],
        ["DELETE", `/admin/students/${studentId}`]
    ];

    for (const [method, route] of routes) {
        const response = await fetch(`${context.baseUrl}${route}`, {
            method,
            headers: { "Content-Type": "application/json" },
            body: method === "GET" ? undefined : JSON.stringify({})
        });
        assert.equal(response.status, 401, `${method} ${route} should require an admin cookie`);
    }
});
