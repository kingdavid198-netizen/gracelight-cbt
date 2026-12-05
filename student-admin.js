const crypto = require("node:crypto");
const path = require("node:path");
const mongoose = require("mongoose");
const multer = require("multer");
const XLSX = require("xlsx");
const { hashPassword } = require("./admin-auth");
const { normalizeRegistrationNumber } = require("./Student");

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const ACCESS_CODE_LENGTH = 6;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_ROSTER_ROWS = 5000;
const MAX_HEADER_ROWS = 20;
const HASH_CONCURRENCY = 4;
const ALLOWED_EXTENSIONS = new Set([".xlsx", ".xls", ".csv"]);

class RosterError extends Error {
    constructor(message, status = 400) {
        super(message);
        this.status = status;
    }
}

function stringValue(value) {
    if (typeof value === "string") return value;
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return "";
}

function generateAccessCode(randomInt = crypto.randomInt) {
    let code = "";
    for (let index = 0; index < ACCESS_CODE_LENGTH; index += 1) {
        code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    }
    return code;
}

async function mapWithConcurrency(items, concurrency, callback) {
    const results = new Array(items.length);
    let nextIndex = 0;
    const workerCount = Math.min(concurrency, items.length);

    await Promise.all(Array.from({ length: workerCount }, async () => {
        while (nextIndex < items.length) {
            const index = nextIndex;
            nextIndex += 1;
            results[index] = await callback(items[index], index);
        }
    }));

    return results;
}

function prepareRosterRows(rows) {
    const candidates = [];
    const emptyNameRows = [];
    const invalidRows = [];
    const rowsByRegistrationNumber = new Map();

    rows.forEach(row => {
        const rowNumber = row.rowNumber;
        const fullName = stringValue(row.fullName).trim();
        if (!fullName) {
            emptyNameRows.push({ row: rowNumber, reason: "empty_name" });
            return;
        }
        if (fullName.length > 200) {
            invalidRows.push({ row: rowNumber, reason: "full_name_too_long" });
            return;
        }

        const registrationNumber = normalizeRegistrationNumber(row.registrationNumber);
        if (!registrationNumber || registrationNumber.length > 80) {
            invalidRows.push({ row: rowNumber, reason: "invalid_registration_number" });
            return;
        }

        const className = stringValue(row.class).trim();
        if (className.length > 100) {
            invalidRows.push({ row: rowNumber, reason: "class_too_long" });
            return;
        }

        const normalizedRow = { row: rowNumber, registrationNumber, fullName, class: className };
        candidates.push(normalizedRow);
        const matchingRows = rowsByRegistrationNumber.get(registrationNumber) || [];
        matchingRows.push(normalizedRow);
        rowsByRegistrationNumber.set(registrationNumber, matchingRows);
    });

    const duplicates = [];
    const duplicateNumbers = new Set();
    for (const [registrationNumber, matchingRows] of rowsByRegistrationNumber) {
        if (matchingRows.length > 1) {
            duplicateNumbers.add(registrationNumber);
            duplicates.push({
                registrationNumber,
                rows: matchingRows.map(row => row.row)
            });
        }
    }

    const duplicateRowCount = duplicates.reduce((count, duplicate) => count + duplicate.rows.length, 0);
    const validRows = candidates.filter(row => !duplicateNumbers.has(row.registrationNumber));
    return {
        rows: validRows,
        emptyNameRows,
        invalidRows,
        duplicates,
        skipped: emptyNameRows.length + invalidRows.length + duplicateRowCount
    };
}

function parseRosterFile(buffer, filename) {
    const extension = path.extname(filename || "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(extension)) {
        throw new RosterError("Upload an .xlsx, .xls, or .csv roster file.");
    }

    let workbook;
    try {
        workbook = XLSX.read(buffer, {
            type: "buffer",
            sheetRows: MAX_ROSTER_ROWS + MAX_HEADER_ROWS + 1,
            raw: extension === ".csv",
            cellFormula: false
        });
    } catch (error) {
        throw new RosterError("The roster file could not be read.");
    }

    if (!workbook.SheetNames.length) throw new RosterError("The roster file has no worksheet.");

    const requiredHeaders = ["registrationnumber", "fullname", "class"];
    let bestCandidate = null;
    let selectedCandidate = null;

    for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const matrix = XLSX.utils.sheet_to_json(sheet, {
            header: 1,
            defval: "",
            raw: extension === ".csv",
            blankrows: true
        });
        if (!matrix.length) continue;

        const searchRows = Math.min(matrix.length, MAX_HEADER_ROWS);
        for (let headerRowIndex = 0; headerRowIndex < searchRows; headerRowIndex += 1) {
            const headerIndexes = new Map();
            let duplicateHeader = "";
            matrix[headerRowIndex].forEach((header, index) => {
                const normalizedHeader = stringValue(header)
                    .replace(/^\uFEFF/, "")
                    .trim()
                    .toLowerCase()
                    .replace(/\s+/g, "");
                if (!normalizedHeader) return;
                if (headerIndexes.has(normalizedHeader)) {
                    duplicateHeader = normalizedHeader;
                    return;
                }
                headerIndexes.set(normalizedHeader, index);
            });

            const matchedHeaders = requiredHeaders.filter(header => headerIndexes.has(header)).length;
            const candidate = {
                matrix,
                headerIndexes,
                headerRowIndex,
                matchedHeaders,
                duplicateHeader
            };
            if (!bestCandidate || matchedHeaders > bestCandidate.matchedHeaders) {
                bestCandidate = candidate;
            }
            if (!duplicateHeader && matchedHeaders === requiredHeaders.length) {
                selectedCandidate = candidate;
                break;
            }
        }
        if (selectedCandidate) break;
    }

    if (!bestCandidate) throw new RosterError("The roster file is empty.");
    if (!selectedCandidate) {
        if (bestCandidate.duplicateHeader) {
            throw new RosterError(`The header "${bestCandidate.duplicateHeader}" appears more than once.`);
        }
        const missingHeaders = requiredHeaders.filter(header => !bestCandidate.headerIndexes.has(header));
        throw new RosterError(`Missing required column(s): ${missingHeaders.join(", ")}.`);
    }

    const { matrix, headerIndexes, headerRowIndex } = selectedCandidate;
    const dataRows = matrix.slice(headerRowIndex + 1);
    if (dataRows.length > MAX_ROSTER_ROWS) {
        throw new RosterError(`The roster may contain at most ${MAX_ROSTER_ROWS} data rows.`, 413);
    }

    return dataRows.map((cells, index) => ({
        rowNumber: index + headerRowIndex + 2,
        registrationNumber: cells[headerIndexes.get("registrationnumber")],
        fullName: cells[headerIndexes.get("fullname")],
        class: cells[headerIndexes.get("class")]
    }));
}

function publicStudent(student) {
    return {
        id: String(student._id),
        registrationNumber: student.registrationNumber,
        fullName: student.fullName,
        class: student.class || "",
        active: student.active === true,
        accessCodeUpdatedAt: student.accessCodeUpdatedAt || null,
        createdAt: student.createdAt || null,
        updatedAt: student.updatedAt || null
    };
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function createRosterUpload() {
    return multer({
        storage: multer.memoryStorage(),
        limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 },
        fileFilter(req, file, callback) {
            if (!ALLOWED_EXTENSIONS.has(path.extname(file.originalname || "").toLowerCase())) {
                const error = new Error("Upload an .xlsx, .xls, or .csv roster file.");
                error.code = "INVALID_FILE_TYPE";
                return callback(error);
            }
            return callback(null, true);
        }
    }).single("file");
}

function registerStudentAdminRoutes(app, { Student, adminAuth, logger = console }) {
    const rosterUpload = createRosterUpload();

    function setNoStore(req, res, next) {
        res.set("Cache-Control", "no-store");
        return next();
    }

    function receiveRoster(req, res, next) {
        rosterUpload(req, res, error => {
            if (error) {
                const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
                const message = error.code === "LIMIT_FILE_SIZE"
                    ? "The roster file exceeds the 5 MB limit."
                    : error.message || "The roster file could not be uploaded.";
                return res.status(status).json({ success: false, message });
            }
            if (!req.file) {
                return res.status(400).json({ success: false, message: "Choose a roster file to upload." });
            }
            return next();
        });
    }

    app.post(
        "/admin/students/import",
        setNoStore,
        adminAuth.requireAdmin,
        receiveRoster,
        async (req, res) => {
            let report = {
                created: 0,
                updated: 0,
                skipped: 0,
                duplicates: [],
                invalid: [],
                failed: []
            };
            const codes = [];

            try {
                const inputRows = parseRosterFile(req.file.buffer, req.file.originalname);
                const prepared = prepareRosterRows(inputRows);
                report.skipped = prepared.skipped;
                report.duplicates = prepared.duplicates;
                report.invalid = [...prepared.emptyNameRows, ...prepared.invalidRows];

                const registrationNumbers = prepared.rows.map(row => row.registrationNumber);
                const existingStudents = registrationNumbers.length
                    ? await Student.find({ registrationNumber: { $in: registrationNumbers } })
                        .select("registrationNumber")
                        .lean()
                    : [];
                const existingNumbers = new Set(existingStudents.map(student => student.registrationNumber));
                const newRows = prepared.rows.filter(row => !existingNumbers.has(row.registrationNumber));
                const newCodes = await mapWithConcurrency(newRows, HASH_CONCURRENCY, async row => {
                    const code = generateAccessCode();
                    return {
                        row,
                        code,
                        accessCodeHash: await hashPassword(code)
                    };
                });
                const newCodeByRegistration = new Map(
                    newCodes.map(item => [item.row.registrationNumber, item])
                );

                for (const row of prepared.rows) {
                    if (existingNumbers.has(row.registrationNumber)) {
                        const updated = await Student.findOneAndUpdate(
                            { registrationNumber: row.registrationNumber },
                            { $set: { fullName: row.fullName, class: row.class } },
                            { new: true, runValidators: true }
                        );
                        if (!updated) {
                            throw new Error("An existing student disappeared during the import.");
                        }
                        report.updated += 1;
                        continue;
                    }

                    const newStudent = new Student({
                        registrationNumber: row.registrationNumber,
                        fullName: row.fullName,
                        class: row.class,
                        accessCodeHash: newCodeByRegistration.get(row.registrationNumber).accessCodeHash,
                        accessCodeUpdatedAt: new Date(),
                        active: true
                    });
                    try {
                        await newStudent.save();
                        report.created += 1;
                        codes.push({
                            registrationNumber: row.registrationNumber,
                            fullName: row.fullName,
                            class: row.class,
                            code: newCodeByRegistration.get(row.registrationNumber).code
                        });
                    } catch (error) {
                        if (error.code !== 11000) throw error;
                        const concurrentStudent = await Student.findOneAndUpdate(
                            { registrationNumber: row.registrationNumber },
                            { $set: { fullName: row.fullName, class: row.class } },
                            { new: true, runValidators: true }
                        );
                        if (!concurrentStudent) throw error;
                        report.updated += 1;
                    }
                }

                return res.json({ success: true, report, codes });
            } catch (error) {
                if (error instanceof RosterError) {
                    return res.status(error.status).json({ success: false, message: error.message });
                }
                logger.error(`Student roster import failed (${error.name || "Error"}).`);
                report.failed.push({ reason: "database_or_hash_error" });
                return res.status(500).json({
                    success: false,
                    message: "The import stopped. Review the report and any one-time codes before retrying.",
                    report,
                    codes
                });
            }
        }
    );

    app.post("/admin/students", setNoStore, adminAuth.requireAdmin, async (req, res) => {
        const body = req.body;
        const allowedFields = new Set(["registrationNumber", "fullName", "class"]);
        if (!body || typeof body !== "object" || Array.isArray(body) ||
            Object.keys(body).some(key => !allowedFields.has(key))) {
            return res.status(400).json({ success: false, message: "Only registrationNumber, fullName, and class may be sent." });
        }
        if (body.class !== undefined && typeof body.class !== "string") {
            return res.status(400).json({ success: false, message: "Class must be text." });
        }
        if (typeof body.registrationNumber !== "string" && typeof body.registrationNumber !== "number") {
            return res.status(400).json({ success: false, message: "Enter a registration number." });
        }
        if (typeof body.fullName !== "string") {
            return res.status(400).json({ success: false, message: "Enter the student's full name." });
        }

        // Use the same rules as a one-row roster upload.
        const prepared = prepareRosterRows([{
            rowNumber: 1,
            registrationNumber: body.registrationNumber,
            fullName: body.fullName,
            class: body.class === undefined ? "" : body.class
        }]);
        if (!prepared.rows.length) {
            const reason = (prepared.emptyNameRows[0] || prepared.invalidRows[0] || {}).reason;
            const messages = {
                empty_name: "Enter the student's full name.",
                full_name_too_long: "Full name must be 200 characters or fewer.",
                invalid_registration_number: "Enter a valid registration number (80 characters or fewer).",
                class_too_long: "Class must be 100 characters or fewer."
            };
            return res.status(400).json({ success: false, message: messages[reason] || "Check the student's details." });
        }
        const row = prepared.rows[0];

        const alreadyExists = () => res.status(409).json({
            success: false,
            message: `A student with registration number ${row.registrationNumber} already exists. Use Edit to change their details.`
        });

        try {
            const existing = await Student.find({ registrationNumber: { $in: [row.registrationNumber] } })
                .select("registrationNumber")
                .lean();
            if (existing.length) return alreadyExists();

            const code = generateAccessCode();
            const student = new Student({
                registrationNumber: row.registrationNumber,
                fullName: row.fullName,
                class: row.class,
                accessCodeHash: await hashPassword(code),
                accessCodeUpdatedAt: new Date(),
                active: true
            });
            try {
                await student.save();
            } catch (error) {
                if (error && error.code === 11000) return alreadyExists();
                throw error;
            }
            return res.status(201).json({ success: true, student: publicStudent(student), code });
        } catch (error) {
            logger.error(`Student create failed (${error.name || "Error"}).`);
            return res.status(500).json({ success: false, message: "Unable to add this student." });
        }
    });

    app.get("/admin/students", setNoStore, adminAuth.requireAdmin, async (req, res) => {
        const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
        const className = typeof req.query.class === "string" ? req.query.class.trim().slice(0, 100) : "";
        const pageValue = req.query.page === undefined ? "1" : String(req.query.page);
        const limitValue = req.query.limit === undefined ? "50" : String(req.query.limit);
        if (!/^[1-9]\d*$/.test(pageValue) || !/^[1-9]\d*$/.test(limitValue)) {
            return res.status(400).json({ success: false, message: "Page and limit must be positive integers." });
        }
        const page = Number(pageValue);
        const pageSize = Math.min(Number(limitValue), 100);
        if (!Number.isSafeInteger(page) || !Number.isSafeInteger(pageSize)) {
            return res.status(400).json({ success: false, message: "Page or limit is out of range." });
        }

        const filters = {};
        if (className) filters.class = className;
        if (query) {
            const escaped = escapeRegex(query);
            filters.$or = [
                { fullName: { $regex: escaped, $options: "i" } },
                { registrationNumber: { $regex: escaped, $options: "i" } }
            ];
        }

        try {
            const [students, total] = await Promise.all([
                Student.find(filters)
                    .select("registrationNumber fullName class active accessCodeUpdatedAt createdAt updatedAt")
                    .sort({ registrationNumber: 1 })
                    .skip((page - 1) * pageSize)
                    .limit(pageSize)
                    .lean(),
                Student.countDocuments(filters)
            ]);
            return res.json({
                students: students.map(publicStudent),
                pagination: { page, pageSize, total }
            });
        } catch (error) {
            logger.error(`Student list request failed (${error.name || "Error"}).`);
            return res.status(500).json({ success: false, message: "Unable to load the student list." });
        }
    });

    app.patch("/admin/students/:id", adminAuth.requireAdmin, async (req, res) => {
        const body = req.body;
        const allowedFields = new Set(["fullName", "class", "active"]);
        if (!body || typeof body !== "object" || Array.isArray(body) ||
            Object.keys(body).some(key => !allowedFields.has(key)) ||
            Object.keys(body).length === 0) {
            return res.status(400).json({ success: false, message: "Only fullName, class, and active may be updated." });
        }
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Student ID is invalid." });
        }

        const updates = {};
        if (Object.prototype.hasOwnProperty.call(body, "fullName")) {
            if (typeof body.fullName !== "string" || !body.fullName.trim() || body.fullName.trim().length > 200) {
                return res.status(400).json({ success: false, message: "fullName must be 1 to 200 characters." });
            }
            updates.fullName = body.fullName.trim();
        }
        if (Object.prototype.hasOwnProperty.call(body, "class")) {
            if (typeof body.class !== "string" || body.class.trim().length > 100) {
                return res.status(400).json({ success: false, message: "class must be no more than 100 characters." });
            }
            updates.class = body.class.trim();
        }
        if (Object.prototype.hasOwnProperty.call(body, "active")) {
            if (typeof body.active !== "boolean") {
                return res.status(400).json({ success: false, message: "active must be a boolean." });
            }
            updates.active = body.active;
        }

        try {
            const student = await Student.findByIdAndUpdate(
                req.params.id,
                { $set: updates },
                { new: true, runValidators: true }
            );
            if (!student) return res.status(404).json({ success: false, message: "Student was not found." });
            return res.json({ success: true, student: publicStudent(student) });
        } catch (error) {
            logger.error(`Student update failed (${error.name || "Error"}).`);
            return res.status(500).json({ success: false, message: "Unable to update this student." });
        }
    });

    app.delete("/admin/students/:id", setNoStore, adminAuth.requireAdmin, async (req, res) => {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Student ID is invalid." });
        }
        const body = req.body;
        if (!body || typeof body !== "object" || Array.isArray(body) ||
            Object.keys(body).some(key => key !== "confirmRegistrationNumber") ||
            (typeof body.confirmRegistrationNumber !== "string" && typeof body.confirmRegistrationNumber !== "number")) {
            return res.status(400).json({ success: false, message: "Type the student's registration number to confirm." });
        }

        try {
            const student = await Student.findById(req.params.id)
                .select("registrationNumber fullName")
                .lean();
            if (!student) return res.status(404).json({ success: false, message: "Student was not found." });

            // The typed number must match, so a mis-click cannot delete the wrong student.
            if (normalizeRegistrationNumber(body.confirmRegistrationNumber) !== student.registrationNumber) {
                return res.status(400).json({
                    success: false,
                    message: "The registration number you typed does not match this student. Nothing was deleted."
                });
            }

            const result = await Student.deleteOne({ _id: req.params.id, registrationNumber: student.registrationNumber });
            if (!result || result.deletedCount !== 1) {
                return res.status(404).json({ success: false, message: "Student was not found." });
            }
            return res.json({
                success: true,
                deleted: { registrationNumber: student.registrationNumber, fullName: student.fullName }
            });
        } catch (error) {
            logger.error(`Student delete failed (${error.name || "Error"}).`);
            return res.status(500).json({ success: false, message: "Unable to delete this student." });
        }
    });

    app.post("/admin/students/:id/reset-code", setNoStore, adminAuth.requireAdmin, async (req, res) => {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Student ID is invalid." });
        }
        try {
            const code = generateAccessCode();
            const accessCodeHash = await hashPassword(code);
            const student = await Student.findByIdAndUpdate(
                req.params.id,
                { $set: { accessCodeHash, accessCodeUpdatedAt: new Date() } },
                { new: true, runValidators: true }
            ).select("registrationNumber fullName class active accessCodeUpdatedAt createdAt updatedAt").lean();
            if (!student) return res.status(404).json({ success: false, message: "Student was not found." });
            return res.json({ success: true, student: publicStudent(student), code });
        } catch (error) {
            logger.error(`Student code reset failed (${error.name || "Error"}).`);
            return res.status(500).json({ success: false, message: "Unable to reset this student's code." });
        }
    });
}

module.exports = {
    ACCESS_CODE_LENGTH,
    CODE_ALPHABET,
    HASH_CONCURRENCY,
    MAX_ROSTER_ROWS,
    generateAccessCode,
    mapWithConcurrency,
    parseRosterFile,
    prepareRosterRows,
    publicStudent,
    registerStudentAdminRoutes
};
