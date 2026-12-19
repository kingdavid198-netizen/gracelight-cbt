require('dotenv').config();
const express = require("express");
const fs = require("fs");
const multer = require("multer");
const path = require("path");
const XLSX = require("xlsx");
const mongoose = require("mongoose");
const { connect, requireTestDatabase } = require("./db-connect");
const crypto = require("crypto");
const { createAdminAuth } = require("./admin-auth");
const { createMongoAdminStore } = require("./admin-credentials");
const { sendAdminResetEmail } = require("./gmail-mailer");
const { normalizeSections, splitAttemptSections } = require("./multi-exam");
const { createUsePinHandler } = require("./pin-auth");
const Student = require("./Student");
const { registerStudentAdminRoutes } = require("./student-admin");
const { registerSiteImageRoutes } = require("./site-images");
const { createStudentAuth, registerStudentAuthRoutes } = require("./student-auth");
const { safeQuestionImage } = require("./question-image");
const { cleanExplanation, fillMissingExplanations } = require("./question-explanation");
const Question = require("./Question");
const ExamAttempt = require("./ExamAttempt");
const CandidatePhoto = require("./CandidatePhoto");
const markAttempt = require("./exam-marking");
const {
    deterministicResultId,
    finalizeAttemptResult,
    formatLagosDate,
    getAttemptAnswerConflict
} = require("./attempt-result");
const Result = require("./Result");
const Pin = require("./Pin");
const { loadExamPass, decideAttemptStart } = require("./exam-pass");
const { createStudentIdentity } = require("./student-identity");
const { clientIp } = require("./client-ip");
const { validateQuestionRows, splitNewAndExisting } = require("./question-import");
const Formula = require("./Formula");
const Assignment = require("./Assignment");
const Submission = require("./Submission");
const ExamConfig = require("./ExamConfig");
const IntegrityEvent = require("./IntegrityEvent");
const GameSession = require("./GameSession");
const { registerMillionaireRoutes } = require("./millionaire-routes");
const { registerBeatTheClockRoutes } = require("./beat-the-clock-routes");
const Challenge = require("./Challenge");
const { registerFriendChallengeRoutes } = require("./friend-challenge-routes");
const { registerThreeLivesRoutes } = require("./three-lives-routes");
const DailySet = require("./DailySet");
const { registerDailyChallengeRoutes } = require("./daily-challenge-routes");
const cloudinary = require("./cloudinary");

const app = express();
app.set("trust proxy", 1);

const integrityIpBuckets = new Map();
const answerAttemptBuckets = new Map();
const candidatePhotoIpBuckets = new Map();
const integrityRateWindowMs = 60 * 1000;
const integrityRateLimit = 30;
const attemptAnswerRateLimit = 120;
const candidatePhotoRateLimit = 10;
const attemptSubmitGraceMs = 15 * 1000;
const requiresTestDatabase = process.env.NODE_ENV === "test" || process.env.REQUIRE_TEST_DATABASE === "true";

const integrityBucketCleanup = setInterval(() => {
    const cutoff = Date.now() - integrityRateWindowMs;
    for (const buckets of [integrityIpBuckets, answerAttemptBuckets, candidatePhotoIpBuckets]) {
        for (const [key, timestamps] of buckets) {
            const recent = timestamps.filter(timestamp => timestamp > cutoff);
            if (recent.length) {
                buckets.set(key, recent);
            } else {
                buckets.delete(key);
            }
        }
    }
}, integrityRateWindowMs);
if (typeof integrityBucketCleanup.unref === "function") integrityBucketCleanup.unref();

const resourceSubjectAliases = [
    ["Account", "Financial Accounting"],
    ["CRS", "Christian Religious Studies"],
    ["English", "English Language", "Use of English"],
    ["Literature", "Literature in English"]
];

// Notes and assignments are all filed under plain "English", whichever English name was used.
const ENGLISH_SUBJECT_NAMES = ["english", "english language", "use of english"];
function canonicalResourceSubject(subject) {
    const text = String(subject == null ? "" : subject).trim();
    return ENGLISH_SUBJECT_NAMES.includes(text.toLowerCase().replace(/\s+/g, " ")) ? "English" : text;
}

function resourceSubjectFilter(subject) {
    const aliases = resourceSubjectAliases.find(group => group.includes(subject));
    return { $in: aliases || [subject] };
}

if (!fs.existsSync("uploads")) {
    fs.mkdirSync("uploads", { recursive: true });
}

const databaseReady = connect()
.then(async () => {
    if (requiresTestDatabase) {
        requireTestDatabase();
    }
    console.log("MongoDB Connected");
    try {
        await Submission.collection.dropIndex("assignment_1_studentKey_1");
    } catch (error) {
        if (error.code !== 26 && error.code !== 27) throw error;
    }
    await Submission.collection.createIndex(
        { assignment: 1, studentKey: 1 },
        { name: "assignment_student_lookup" }
    );
    // One-time tidy-up: move notes and assignments saved as "English Language" or "Use of English" to "English".
    const oldEnglishNames = ["English Language", "Use of English"];
    const movedNotes = await Formula.updateMany({ subject: { $in: oldEnglishNames } }, { $set: { subject: "English" } });
    const movedAssignments = await Assignment.updateMany({ subject: { $in: oldEnglishNames } }, { $set: { subject: "English" } });
    const movedCount = (movedNotes.modifiedCount || 0) + (movedAssignments.modifiedCount || 0);
    if (movedCount) console.log(`Moved ${movedCount} English notes/assignments to "English"`);
    return true;
})
.catch(error => {
    if (requiresTestDatabase) {
        console.error(`MongoDB test connection failed: ${error.name || "Error"}`);
        process.exit(1);
    }
    console.log(error);
    return false;
});

app.use("/integrity-event", express.json({ limit: "4kb" }));
app.post("/candidate-photo", rateLimitCandidatePhoto, express.json({ limit: "140kb" }), async (req, res) => {
    try {
        const body = req.body || {};
        const studentKey = typeof body.studentKey === "string" ? normalizeStudentKey(body.studentKey) : "";
        const match = typeof body.dataUrl === "string"
            ? body.dataUrl.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/)
            : null;
        if (!studentKey || studentKey.length > 200 || !match || Object.keys(body).some(key => !["studentKey", "dataUrl"].includes(key))) {
            return res.status(400).json({ success: false, message: "A student key and JPEG data URL are required" });
        }

        const jpeg = Buffer.from(match[1], "base64");
        if (jpeg.length > 100 * 1024 || jpeg.toString("base64") !== match[1] ||
            jpeg.length < 3 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8 || jpeg[2] !== 0xff) {
            return res.status(400).json({ success: false, message: "The JPEG photo is invalid or exceeds 100KB" });
        }

        const photo = new CandidatePhoto({
            studentKey,
            dataUrl: body.dataUrl,
            size: jpeg.length
        });
        await photo.save();
        return res.status(201).json({ photoId: String(photo._id) });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Unable to save candidate photo" });
    }
});
/* TODO: Protect candidate photo upload in the security phase. */
app.use(express.json({ limit: "1mb" }));

const adminAuth = createAdminAuth({ store: createMongoAdminStore(), sendResetEmail: sendAdminResetEmail });
app.post("/admin/login", adminAuth.login);
app.post("/admin/logout", adminAuth.logout);
app.get("/admin/session", adminAuth.requireAdmin, adminAuth.session);
app.post("/admin/password", adminAuth.requireAdmin, adminAuth.changePassword);
app.post("/admin/password/forgot", adminAuth.forgotPassword);
app.post("/admin/password/reset", adminAuth.resetPassword);
registerStudentAdminRoutes(app, { Student, adminAuth });
registerSiteImageRoutes(app, { adminAuth, cloudinary, publicDir: path.join(__dirname, "public") });
const studentAuth = createStudentAuth({ Student });
registerStudentAuthRoutes(app, studentAuth);
const studentIdentity = createStudentIdentity({ Student, studentAuth, normalizeStudentKey });
registerMillionaireRoutes(app, { Question, GameSession, studentIdentity, databaseReady });
registerBeatTheClockRoutes(app, { Question, GameSession, studentIdentity, databaseReady });
registerFriendChallengeRoutes(app, { Question, GameSession, Challenge, studentIdentity, databaseReady });
registerThreeLivesRoutes(app, { Question, GameSession, studentIdentity, databaseReady });
registerDailyChallengeRoutes(app, { Question, GameSession, DailySet, studentIdentity, databaseReady });

app.get("/.well-known/assetlinks.json", (req, res) => {
    const packageName = process.env.ANDROID_PACKAGE_NAME?.trim();
    const fingerprints = (process.env.ANDROID_SHA256_FINGERPRINTS || "")
        .split(",")
        .map(fingerprint => fingerprint.trim())
        .filter(Boolean);

    res.type("application/json").json(
        packageName && fingerprints.length
            ? [{
                relation: ["delegate_permission/common.handle_all_urls"],
                target: {
                    namespace: "android_app",
                    package_name: packageName,
                    sha256_cert_fingerprints: fingerprints
                }
            }]
            : []
    );
});

app.use(express.static("public"));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use("/uploads", express.static("uploads"));

// Uploads are only kept on disk until they reach Cloudinary. Remove any copy left behind (for example
// after a failed upload) once it is an hour old.
const UPLOAD_MAX_AGE_MS = 60 * 60 * 1000;
function removeStaleUploads() {
    fs.readdir("uploads", (readError, names) => {
        if (readError) return;
        const cutoff = Date.now() - UPLOAD_MAX_AGE_MS;
        for (const name of names) {
            const filePath = path.join("uploads", name);
            fs.stat(filePath, (statError, stats) => {
                if (!statError && stats.isFile() && stats.mtimeMs < cutoff) {
                    fs.unlink(filePath, () => {});
                }
            });
        }
    });
}
removeStaleUploads();
const staleUploadSweep = setInterval(removeStaleUploads, UPLOAD_MAX_AGE_MS);
if (typeof staleUploadSweep.unref === "function") staleUploadSweep.unref();

const storage = multer.diskStorage({

    destination: function(req, file, cb){
        cb(null, "uploads/");
    },

    filename: function(req, file, cb){

        const uniqueName =
            Date.now() +
            path.extname(file.originalname);

        cb(null, uniqueName);
    }

});

const upload = multer({
  
    storage: storage
});

const submissionUpload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024, files: 10 },
    fileFilter(req, file, callback){
        if (file.mimetype.startsWith("image/") || file.mimetype === "application/pdf") {
            return callback(null, true);
        }
        const error = new Error(`\"${file.originalname}\" is not an image or PDF. Choose image files or PDFs only.`);
        error.code = "INVALID_FILE_TYPE";
        callback(error);
    }
});

const excelUpload = multer({
  storage: multer.memoryStorage()
});


app.get("/topics/:subject", async (req, res) => {

    try {

        const subject = req.params.subject;

        const questions = await Question.find({
            subject: subject
        });

        const topics = [
            ...new Set(
                questions.map(q => q.topic)
            )
        ];

        res.json(topics);

    } catch (error) {

        console.log(error);

        res.json([]);

    }

});

app.post("/formulas", adminAuth.requireAdmin, upload.single("image"), async (req, res) => {

    try {

        let imageUrl = "";

if (req.file) {
  const result = await cloudinary.uploader.upload(
    req.file.path,
    {
      folder: "gracelight-formulas"
    }
  );

  imageUrl = result.secure_url;

  fs.unlinkSync(req.file.path);
}

const formula = new Formula({
  subject: canonicalResourceSubject(req.body.subject),
    topic: req.body.topic || "",
  title: req.body.title,
  content: req.body.content,
  image: imageUrl
});

await formula.save();

        res.json({
            success: true
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            success: false
        });

    }

});

app.get("/formulas", async (req, res) => {

    try {

        const filters = {};
        if (req.query.subject) filters.subject = resourceSubjectFilter(req.query.subject);
        if (req.query.topic) filters.topic = req.query.topic;

        const formulas = await Formula.find(filters)
            .sort({ subject: 1, topic: 1, createdAt: 1, _id: 1 });

        res.json(formulas);

    } catch (error) {

        console.log(error);

        res.json([]);

    }

});

app.put("/formulas/:id", adminAuth.requireAdmin, upload.single("image"), async (req, res) => {

    try {

        const updates = {
            subject: canonicalResourceSubject(req.body.subject),
            topic: req.body.topic || "",
            title: req.body.title,
            content: req.body.content
        };

        if (req.file) {
            const result = await cloudinary.uploader.upload(
                req.file.path,
                {
                    folder: "gracelight-formulas"
                }
            );

            updates.image = result.secure_url;
            fs.unlinkSync(req.file.path);
        }

        const formula = await Formula.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!formula) {
            return res.status(404).json({ success: false, message: "Note not found" });
        }

        res.json({ success: true });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            success: false
        });

    }

});

app.delete("/formulas/:id", adminAuth.requireAdmin, async (req, res) => {

    try {

        await Formula.findByIdAndDelete(
            req.params.id
        );

        res.json({
            success: true
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            success: false
        });

    }

});

app.post("/bulk-formulas", adminAuth.requireAdmin, upload.single("file"), async (req, res) => {

    try {

        const workbook = XLSX.readFile(req.file.path);

        const sheet =
            workbook.Sheets[
                workbook.SheetNames[0]
            ];

        const rows =
            XLSX.utils.sheet_to_json(sheet);

        let count = 0;

        for (const row of rows) {

            await Formula.create({
                
subject: canonicalResourceSubject(row.Subject || row.subject || ""), 
topic: row.Topic || row.topic || "",
title: row.Title || row.title || "",
content: row.Content || row.content || "",
image: row.Image || row.image || ""

            });

            count++;

        }

        fs.unlinkSync(req.file.path);

        res.json({
            success: true,
            count
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            success: false
        });

    }

});

app.get("/assignments", async (req, res) => {
    try {
        const filters = {};
        if (req.query.subject) filters.subject = resourceSubjectFilter(req.query.subject);
        if (req.query.topic) filters.topic = req.query.topic;

        const assignments = await Assignment.find(filters).sort({ dueDate: 1, createdAt: 1, _id: 1 });
        res.json(assignments);
    } catch (error) {
        console.log(error);
        res.json([]);
    }
});

app.post("/bulk-assignments", adminAuth.requireAdmin, upload.single("file"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: "Spreadsheet file is required" });
    }

    let count = 0;
    let skipped = 0;
    try {
        const workbook = XLSX.readFile(req.file.path);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

        for (const row of rows) {
            const subject = canonicalResourceSubject(row.Subject || row.subject || "");
            const topic = row.Topic || row.topic || "";
            const title = row.Title || row.title || "";
            const instructions = row.Instructions || row.instructions || row.Content || row.content || "";
            const rawDueDate = row["Due Date"] || row.DueDate || row.dueDate || "";

            if (!subject || !topic || !title || !instructions) {
                skipped++;
                continue;
            }

            let dueDate = null;
            if (rawDueDate) {
                if (typeof rawDueDate === "number") {
                    const dateParts = XLSX.SSF.parse_date_code(rawDueDate);
                    if (dateParts) {
                        dueDate = new Date(Date.UTC(
                            dateParts.y,
                            dateParts.m - 1,
                            dateParts.d,
                            dateParts.H,
                            dateParts.M,
                            dateParts.S
                        ));
                    }
                } else {
                    const parsedDate = new Date(rawDueDate);
                    if (!Number.isNaN(parsedDate.getTime())) dueDate = parsedDate;
                }
            }

            await Assignment.create({ subject, topic, title, instructions, dueDate });
            count++;
        }

        res.json({ success: true, count, skipped });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to upload assignments" });
    } finally {
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    }
});

app.post("/assignments", adminAuth.requireAdmin, async (req, res) => {
    try {
        const assignment = await Assignment.create({
            subject: canonicalResourceSubject(req.body.subject),
            topic: req.body.topic || "",
            title: req.body.title,
            instructions: req.body.instructions,
            dueDate: req.body.dueDate || null
        });
        res.json({ success: true, assignmentId: assignment._id });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false });
    }
});

app.put("/assignments/:id", adminAuth.requireAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid assignment id" });
        }

        const subject = typeof req.body.subject === "string" ? canonicalResourceSubject(req.body.subject) : "";
        const topic = typeof req.body.topic === "string" ? req.body.topic.trim() : "";
        const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
        const instructions = typeof req.body.instructions === "string" ? req.body.instructions : "";

        if (!subject || !topic || !title || !instructions.trim()) {
            return res.status(400).json({
                success: false,
                message: "Subject, topic, title, and instructions are required"
            });
        }

        let dueDate = null;
        const dueDateText = typeof req.body.dueDate === "string" ? req.body.dueDate.trim() : "";
        if (dueDateText) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDateText)) {
                return res.status(400).json({ success: false, message: "Due date must be a valid date" });
            }
            dueDate = new Date(`${dueDateText}T00:00:00.000Z`);
            if (Number.isNaN(dueDate.getTime()) || dueDate.toISOString().slice(0, 10) !== dueDateText) {
                return res.status(400).json({ success: false, message: "Due date must be a valid date" });
            }
        } else if (req.body.dueDate !== undefined && req.body.dueDate !== null && typeof req.body.dueDate !== "string") {
            return res.status(400).json({ success: false, message: "Due date must be a valid date or empty" });
        }

        const assignment = await Assignment.findByIdAndUpdate(
            req.params.id,
            {
                $set: {
                    subject,
                    topic,
                    title,
                    instructions,
                    dueDate
                }
            },
            { new: true, runValidators: true }
        );

        if (!assignment) {
            return res.status(404).json({ success: false, message: "Assignment not found" });
        }

        res.json({ success: true, assignment });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to update assignment" });
    }
});

app.delete("/assignments/:id", adminAuth.requireAdmin, async (req, res) => {
    try {
        await Assignment.findByIdAndDelete(req.params.id);
        await Submission.deleteMany({ assignment: req.params.id });
        res.json({ success: true });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false });
    }
});

// Students see only their own submissions (see student-identity.js).
app.get("/assignments/:id/submissions", async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.json([]);
        const identity = await studentIdentity.resolve(req, req.query.studentKey);
        if (!identity.ok) return res.status(identity.status).json({ success: false, message: identity.message });
        const submissions = await Submission.find({ assignment: req.params.id, studentKey: identity.studentKey })
            .sort({ submittedAt: -1 });
        res.json(submissions);
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to load your submissions" });
    }
});

// Admins see every student's submission for an assignment.
app.get("/admin/assignments/:id/submissions", adminAuth.requireAdmin, async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.json([]);
        const submissions = await Submission.find({ assignment: req.params.id })
            .sort({ submittedAt: -1 });
        res.json(submissions);
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to load submissions" });
    }
});

app.delete("/assignments/:id/submissions/:submissionId/files/:fileId", async (req, res) => {
    try {
        const identity = await studentIdentity.resolve(req, req.body && req.body.studentKey);
        if (!identity.ok) return res.status(identity.status).json({ success: false, message: identity.message });
        const studentKey = identity.studentKey;
        if (!mongoose.Types.ObjectId.isValid(req.params.id) || !mongoose.Types.ObjectId.isValid(req.params.submissionId)) {
            return res.status(404).json({ success: false, message: "Uploaded file not found" });
        }

        const submission = await Submission.findOne({
            _id: req.params.submissionId,
            assignment: req.params.id,
            studentKey
        });
        if (!submission) {
            return res.status(404).json({ success: false, message: "Uploaded file not found" });
        }

        const submissionFile = submission.files.id(req.params.fileId);
        if (submissionFile) {
            await cloudinary.uploader.destroy(submissionFile.publicId, {
                resource_type: submissionFile.resourceType || "image"
            });
            submission.files.pull(submissionFile._id);
        } else if (req.params.fileId === "legacy" && submission.fileUrl) {
            if (submission.publicId) {
                await cloudinary.uploader.destroy(submission.publicId, {
                    resource_type: submission.resourceType || "image"
                });
            }
            submission.fileUrl = undefined;
            submission.fileName = undefined;
            submission.fileType = undefined;
            submission.publicId = undefined;
            submission.resourceType = undefined;
        } else {
            return res.status(404).json({ success: false, message: "Uploaded file not found" });
        }
        await submission.save();
        res.json({ success: true });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to remove this file" });
    }
});

app.post("/assignments/:id/submissions", (req, res, next) => {
    submissionUpload.array("files", 10)(req, res, error => {
        if (error) {
            const message = error.code === "LIMIT_FILE_SIZE"
                ? "One of the selected files is larger than 10 MB. Each file must be 10 MB or smaller."
                : error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE"
                    ? "Choose no more than 10 files per submission."
                    : error.message;
            for (const file of req.files || []) {
                if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
            }
            return res.status(400).json({ success: false, message });
        }
        next();
    });
}, async (req, res) => {
    const files = req.files || [];
    const uploadedFiles = [];
    let uploadingFile = null;
    try {
        if (!await databaseReady) {
            return res.status(503).json({ success: false, message: "Submission service is unavailable" });
        }
        const identity = await studentIdentity.resolve(req, req.body.studentName || req.body.studentKey);
        if (!identity.ok) return res.status(identity.status).json({ success: false, message: identity.message });
        const studentKey = identity.studentKey;
        const answer = String(req.body.answer || "").trim();
        if (!answer && !files.length) {
            return res.status(400).json({ success: false, message: "Write an answer or choose a file to submit" });
        }
        if (!mongoose.Types.ObjectId.isValid(req.params.id) || !await Assignment.exists({ _id: req.params.id })) {
            return res.status(404).json({ success: false, message: "This assignment is no longer available" });
        }

        for (const file of files) {
            uploadingFile = file;
            const result = await cloudinary.uploader.upload(file.path, {
                folder: "gracelight-assignment-submissions",
                resource_type: "auto"
            });
            uploadedFiles.push({
                url: result.secure_url,
                originalName: file.originalname,
                publicId: result.public_id,
                fileType: file.mimetype,
                resourceType: result.resource_type
            });
        }

        uploadingFile = null;
        const submission = await Submission.create({
            assignment: req.params.id,
            studentKey,
            studentName: identity.studentName,
            answer,
            files: uploadedFiles,
            submittedAt: new Date()
        });
        uploadedFiles.length = 0;
        res.json({ success: true, submissionId: submission._id });
    } catch (error) {
        console.log(error);
        for (const file of uploadedFiles) {
            try {
                await cloudinary.uploader.destroy(file.publicId, {
                    resource_type: file.resourceType || "image"
                });
            } catch (cleanupError) {
                console.log(cleanupError);
            }
        }
        const message = uploadingFile
            ? `Unable to upload \"${uploadingFile.originalname}\". No submission was saved.`
            : "Unable to save your submission. No submission was saved.";
        res.status(500).json({ success: false, message });
    } finally {
        for (const file of files) {
            if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
        }
    }
});

// This endpoint returns answer keys and is restricted to authenticated admins.
app.get("/questions", adminAuth.requireAdmin, async (req, res) => {

    try {

        const questions = await Question.find();

        res.json(questions);

    } catch (error) {

        console.log(error);

        res.json([]);

    }

});

function shuffleItems(items) {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index--) {
        const swapIndex = crypto.randomInt(index + 1);
        [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
}

function getAttemptOptionOrder(attempt) {
    return new Map((attempt.optionOrder || []).map(entry => [String(entry.questionId), entry.order]));
}

async function getAttemptQuestions(attempt) {
    const questions = await Question.find({ _id: { $in: attempt.questionIds } }).lean();
    const questionMap = new Map(questions.map(question => [String(question._id), question]));
    const optionOrder = getAttemptOptionOrder(attempt);
    const labels = ["A", "B", "C", "D"];
    return attempt.questionIds.map((questionId, index) => {
        const question = questionMap.get(String(questionId));
        if (!question) return null;
        const order = optionOrder.get(String(questionId)) || labels;
        const options = {};
        labels.forEach((label, optionIndex) => {
            options[label] = question[`option${order[optionIndex]}`] || "";
        });
        return {
            questionId: String(question._id),
            questionNumber: index + 1,
            question: question.question || "",
            image: question.image || "",
            options
        };
    }).filter(Boolean);
}

async function buildAttemptResponse(attempt, now = new Date()) {
    const response = {
        attemptId: attempt.attemptId,
        studentKey: attempt.studentKey,
        candidateName: attempt.candidateName,
        subject: attempt.subject,
        topic: attempt.topic,
        startedAt: attempt.startedAt,
        endsAt: attempt.endsAt,
        serverNow: now,
        status: attempt.status,
        questions: await getAttemptQuestions(attempt),
        answers: attempt.answers || {},
        ...(Array.isArray(attempt.sections) && attempt.sections.length > 1
            ? { sections: attempt.sections.map(section => ({ subject: section.subject, topic: section.topic, questionCount: section.questionCount })) }
            : {})
    };
    if (attempt.status !== "active") {
        const result = attempt.resultId ? await Result.findById(attempt.resultId).lean() : null;
        response.result = result || null;
        response.resultId = result ? String(result._id) : null;
    }
    return response;
}

async function finalizeAttempt(attempt, finalizedAt = new Date()) {
    const finalized = await finalizeAttemptResult(attempt, finalizedAt, {
        findResultById: resultId => Result.findById(resultId),
        claimResultId: (attemptId, resultId, submittedAt) => ExamAttempt.findOneAndUpdate(
            {
                attemptId,
                status: "active",
                $or: [{ resultId: { $exists: false } }, { resultId: null }]
            },
            { $set: { resultId, submittedAt } },
            { new: true }
        ),
        findAttempt: attemptId => ExamAttempt.findOne({ attemptId }),
        // A multi-subject exam's first subject is the attempt's main result; the others follow below.
        buildResult: async (resultId, claimedAttempt, resultDate) =>
            new Result({ _id: resultId, ...(await buildSectionResults(claimedAttempt, resultDate))[0] }),
        saveResult: resultDocument => resultDocument.save(),
        completeAttempt: async (currentAttempt, result, resultDate) => {
            // Create the other subjects' results before marking the attempt finished, so an
            // interrupted submit is completed by the next try (or the expiry sweep).
            if (Array.isArray(currentAttempt.sections) && currentAttempt.sections.length > 1) {
                await ensureSectionResults(currentAttempt, result);
            }
            const status = resultDate.getTime() >= currentAttempt.endsAt.getTime() + attemptSubmitGraceMs
                ? "expired"
                : "submitted";
            const updatedAttempt = await ExamAttempt.findOneAndUpdate(
                { attemptId: currentAttempt.attemptId, status: "active" },
                { $set: { status, submittedAt: resultDate, resultId: result._id } },
                { new: true }
            );
            return updatedAttempt || ExamAttempt.findOne({ attemptId: currentAttempt.attemptId });
        }
    });
    return finalized;
}

// One result per subject. For a one-subject exam this is a single entry covering every question.
async function buildSectionResults(attempt, resultDate) {
    const questions = await Question.find({ _id: { $in: attempt.questionIds } }).lean();
    const questionMap = new Map(questions.map(question => [String(question._id), question]));
    const optionOrder = getAttemptOptionOrder(attempt);
    const answers = attempt.answers || {};
    const sections = splitAttemptSections(attempt);
    const multi = sections.length > 1;

    return sections.map(section => {
        const sectionIds = section.questionIds;
        const orderedQuestions = sectionIds.map(questionId => questionMap.get(String(questionId))).filter(Boolean);
        const { score, review: answersReview } = markAttempt(orderedQuestions, optionOrder, answers);
        const totalQuestions = sectionIds.length;
        const percentage = totalQuestions ? Math.round((score / totalQuestions) * 100) : 0;
        const remark = percentage >= 80 ? "Excellent" : percentage >= 50 ? "Pass" : "Fail";
        return {
            studentKey: attempt.studentKey,
            candidateName: attempt.candidateName,
            photoId: attempt.photoId,
            subject: section.subject,
            topic: section.topic,
            score,
            totalQuestions,
            percentage,
            remark,
            date: formatLagosDate(resultDate),
            answersReview,
            attemptId: attempt.attemptId,
            ...(multi ? { sectionIndex: section.sectionIndex, sectionCount: section.sectionCount } : {})
        };
    });
}

// Creates the results for subjects 2 to 4 of a multi-subject exam. Safe to run again:
// each has a fixed id, so a repeat finds the existing result instead of making a copy.
async function ensureSectionResults(attempt, mainResult) {
    const resultDate = attempt.submittedAt || (mainResult && mainResult.createdAt) || new Date();
    const built = await buildSectionResults(attempt, resultDate);
    for (let index = 1; index < built.length; index++) {
        const resultId = deterministicResultId(`${attempt.attemptId}:section:${index}`);
        if (await Result.exists({ _id: resultId })) continue;
        try {
            await new Result({ _id: resultId, ...built[index], createdAt: resultDate }).save();
        } catch (error) {
            if (error.code !== 11000) throw error;
        }
    }
}

function rateLimitCandidatePhoto(req, res, next) {
    const key = clientIp(req);
    const now = Date.now();
    const recent = (candidatePhotoIpBuckets.get(key) || [])
        .filter(timestamp => now - timestamp < integrityRateWindowMs);
    if (recent.length >= candidatePhotoRateLimit) {
        candidatePhotoIpBuckets.set(key, recent);
        return res.status(429).json({ success: false, message: "Too many candidate photo uploads" });
    }
    recent.push(now);
    candidatePhotoIpBuckets.set(key, recent);
    return next();
}

function rateLimitAttemptAnswers(req, res, next) {
    const attemptId = req.params.attemptId;
    const now = Date.now();
    const recent = (answerAttemptBuckets.get(attemptId) || []).filter(timestamp => now - timestamp < integrityRateWindowMs);
    if (recent.length >= attemptAnswerRateLimit) {
        answerAttemptBuckets.set(attemptId, recent);
        return res.status(429).json({ success: false, message: "Too many answer saves" });
    }
    recent.push(now);
    answerAttemptBuckets.set(attemptId, recent);
    next();
}

app.post("/attempt/start", async (req, res) => {
    try {
        const body = req.body || {};
        const allowedFields = new Set(["studentKey", "candidateName", "subject", "topic", "photoId", "sections"]);
        if (typeof body !== "object" || Array.isArray(body) || Object.keys(body).some(key => !allowedFields.has(key))) {
            return res.status(400).json({ success: false, message: "Invalid exam start request" });
        }
        if (typeof body.studentKey !== "string") {
            return res.status(400).json({ success: false, message: "Student key must be a string" });
        }
        let studentKey = normalizeStudentKey(body.studentKey);
        let candidateName = typeof body.candidateName === "string" ? body.candidateName.trim() : "";
        let subject = typeof body.subject === "string" ? body.subject.trim() : "";
        let topic = typeof body.topic === "string" ? body.topic.trim() : "";
        // Several subjects in one sitting (JAMB style): one PIN, one timer, English compulsory.
        let sections = null;
        if (body.sections !== undefined) {
            const chosen = normalizeSections(body.sections);
            if (chosen.error) return res.status(400).json({ success: false, message: chosen.error });
            sections = chosen.sections;
            subject = chosen.subject;
            topic = chosen.topic;
        }
        const labelLimit = sections ? 700 : 200;
        if (!studentKey || studentKey.length > 200 || !candidateName || candidateName.length > 200 || !subject || subject.length > labelLimit || !topic || topic.length > labelLimit) {
            return res.status(400).json({ success: false, message: "Candidate, student key, subject and topic are required" });
        }

        // A signed-in student always sits the exam under their roster name; "required" mode needs a sign-in.
        const signedInStudent = await studentAuth.currentStudent(req);
        if (!signedInStudent && studentAuth.loginMode() === "required") {
            return res.status(401).json({ success: false, message: "Please sign in with your registration number and access code before starting the exam." });
        }
        if (signedInStudent) {
            studentKey = normalizeStudentKey(signedInStudent.fullName);
            candidateName = signedInStudent.fullName;
        }
        const signedInKey = signedInStudent ? studentKey : null;

        // The exam pass proves this browser used a valid PIN (see exam-pass.js).
        const pin = await loadExamPass(req, Pin);
        if (!pin) {
            return res.status(403).json({ success: false, message: "Your exam PIN pass is missing or has expired. Go back to the login page and enter your exam PIN again." });
        }

        let photoId;
        if (body.photoId !== undefined && body.photoId !== null && body.photoId !== "") {
            if (typeof body.photoId !== "string" || !mongoose.Types.ObjectId.isValid(body.photoId)) {
                return res.status(400).json({ success: false, message: "Candidate photo id is invalid" });
            }
            const photo = await CandidatePhoto.findById(body.photoId).select("studentKey").lean();
            if (!photo || photo.studentKey !== studentKey) {
                return res.status(404).json({ success: false, message: "Candidate photo was not found for this student" });
            }
            photoId = String(photo._id);
        }

        const now = new Date();
        const expireIfOverdue = async attempt => {
            if (attempt && attempt.status === "active" && now.getTime() >= attempt.endsAt.getTime() + attemptSubmitGraceMs) {
                return (await finalizeAttempt(attempt, now)).attempt;
            }
            return attempt;
        };
        const linkedAttempt = pin.attemptId ? await expireIfOverdue(await ExamAttempt.findOne({ attemptId: pin.attemptId })) : null;
        let activeAttempt = pin.attemptId ? null : await expireIfOverdue(await ExamAttempt.findOne({ studentKey, subject, topic, status: "active" }));
        if (activeAttempt && activeAttempt.status !== "active") activeAttempt = null;

        const decision = decideAttemptStart({ pin, linkedAttempt, activeAttempt, request: { studentKey, subject, topic }, signedInKey });
        if (decision.action === "reject") {
            return res.status(decision.status).json({ success: false, message: decision.message });
        }
        if (decision.action === "resume") {
            if (!pin.attemptId) {
                await Pin.updateOne({ _id: pin._id, attemptId: null }, { $set: { attemptId: decision.attempt.attemptId } });
            }
            return res.json(await buildAttemptResponse(decision.attempt, now));
        }

        // Each subject keeps its own questions and time; a multi-subject exam adds the times together.
        const plannedSections = sections || [{ subject, topic }];
        const builtSections = [];
        for (const section of plannedSections) {
            const sectionQuestions = await Question.find({ subject: section.subject, topic: section.topic }).select("_id").lean();
            if (!sectionQuestions.length) {
                return res.status(404).json({
                    success: false,
                    message: sections
                        ? `No questions are available for ${section.subject} (${section.topic}). Choose another topic.`
                        : "No questions are available for this exam"
                });
            }
            let config = await ExamConfig.findOne({ subject: section.subject, topic: section.topic });
            if (!config) config = await ExamConfig.findOne({ subject: section.subject, topic: "" });
            const configuredDuration = Number(config && config.durationMinutes);
            builtSections.push({
                subject: section.subject,
                topic: section.topic,
                questions: shuffleItems(sectionQuestions),
                durationMinutes: Number.isFinite(configuredDuration) && configuredDuration > 0 ? configuredDuration : 30
            });
        }
        const durationMinutes = builtSections.reduce((sum, section) => sum + section.durationMinutes, 0);
        const orderedQuestions = builtSections.flatMap(section => section.questions);
        const labels = ["A", "B", "C", "D"];
        const optionOrder = orderedQuestions.map(question => ({
            questionId: question._id,
            order: shuffleItems(labels)
        }));
        const startedAt = new Date();
        const newAttemptId = crypto.randomUUID();

        // Claim the pass for this exam first, so one PIN can never start two exams (e.g. a double click).
        const claimedPin = await Pin.findOneAndUpdate(
            { _id: pin._id, attemptId: null },
            { $set: { attemptId: newAttemptId } },
            { new: true }
        );
        if (!claimedPin) {
            const current = await Pin.findById(pin._id).lean();
            const concurrent = current && current.attemptId ? await ExamAttempt.findOne({ attemptId: current.attemptId }) : null;
            if (concurrent && concurrent.studentKey === studentKey && concurrent.subject === subject && concurrent.topic === topic) {
                return res.json(await buildAttemptResponse(concurrent, new Date()));
            }
            if (current && current.attemptId && !concurrent) {
                // Another request from this browser is creating the exam right now.
                return res.status(409).json({ success: false, message: "Your exam is still being prepared. Please wait a moment and press Retry." });
            }
            return res.status(409).json({ success: false, message: "This exam PIN has already been used for another exam. Please get a new PIN from the school." });
        }

        const attempt = new ExamAttempt({
            attemptId: newAttemptId,
            pinId: pin._id,
            studentKey,
            candidateName,
            photoId,
            subject,
            topic,
            questionIds: orderedQuestions.map(question => question._id),
            optionOrder,
            answers: {},
            startedAt,
            endsAt: new Date(startedAt.getTime() + durationMinutes * 60 * 1000),
            status: "active",
            ...(sections ? {
                sections: builtSections.map(section => ({
                    subject: section.subject,
                    topic: section.topic,
                    questionCount: section.questions.length
                }))
            } : {})
        });

        try {
            await attempt.save();
        } catch (error) {
            // Release the pass so the student can retry with the same PIN.
            await Pin.updateOne({ _id: pin._id, attemptId: newAttemptId }, { $set: { attemptId: null } });
            if (error.code !== 11000) throw error;
            return res.status(409).json({ success: false, message: "This exam is already in progress for this candidate on another device. Continue on that device, or ask the school for help." });
        }
        return res.json(await buildAttemptResponse(attempt, new Date()));
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to start or resume the exam" });
    }
});

app.get("/attempt/:attemptId", async (req, res) => {
    try {
        let attempt = await ExamAttempt.findOne({ attemptId: req.params.attemptId });
        if (!attempt) return res.status(404).json({ success: false, message: "Exam attempt was not found" });
        const now = new Date();
        if (attempt.status === "active" && now.getTime() >= attempt.endsAt.getTime() + attemptSubmitGraceMs) {
            const finalized = await finalizeAttempt(attempt, now);
            attempt = finalized.attempt;
        }
        return res.json(await buildAttemptResponse(attempt, now));
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to load this exam attempt" });
    }
});

// The exam page checks in every 20 seconds: this records that it is still open, and tells it
// whether the exam is still running (so a "Submit now" from Exam day reaches the candidate).
app.post("/attempt/:attemptId/heartbeat", async (req, res) => {
    try {
        const attempt = await ExamAttempt.findOne({ attemptId: req.params.attemptId }).select("status lastSeenAt").lean();
        if (!attempt) return res.status(404).json({ success: false, message: "Exam attempt was not found" });
        const now = new Date();
        if (attempt.status === "active" && (!attempt.lastSeenAt || now - new Date(attempt.lastSeenAt) > 10000)) {
            await ExamAttempt.updateOne(
                { attemptId: req.params.attemptId, status: "active" },
                { $set: { lastSeenAt: now } },
                { timestamps: false }
            );
        }
        res.json({ success: true, status: attempt.status, serverNow: now });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to check this exam attempt" });
    }
});

app.put("/attempt/:attemptId/answers", rateLimitAttemptAnswers, async (req, res) => {
    try {
        const body = req.body || {};
        if (!body.answers || typeof body.answers !== "object" || Array.isArray(body.answers) || Object.keys(body).some(key => key !== "answers")) {
            return res.status(400).json({ success: false, message: "An answers object is required" });
        }
        const attempt = await ExamAttempt.findOne({ attemptId: req.params.attemptId });
        if (!attempt) return res.status(404).json({ success: false, message: "Exam attempt was not found" });
        const conflict = getAttemptAnswerConflict(attempt);
        if (conflict === "finalizing") return res.status(409).json({ success: false, message: "This exam attempt is being finalized" });
        if (conflict === "inactive") return res.status(409).json({ success: false, message: "This exam attempt is no longer active" });
        if (conflict === "deadline") return res.status(409).json({ success: false, message: "The exam deadline has passed" });

        const questionIds = new Set(attempt.questionIds.map(id => String(id)));
        const allowedOptions = new Set(["A", "B", "C", "D"]);
        const changes = Object.entries(body.answers);
        if (!changes.length || changes.length > questionIds.size) {
            return res.status(400).json({ success: false, message: "The answer changes are invalid" });
        }
        for (const [questionId, selected] of changes) {
            if (!questionIds.has(questionId) || typeof selected !== "string" || !allowedOptions.has(selected)) {
                return res.status(400).json({ success: false, message: "One or more submitted answers are invalid" });
            }
        }
        const answers = { ...(attempt.answers || {}) };
        for (const [questionId, selected] of changes) answers[questionId] = selected;
        attempt.answers = answers;
        attempt.markModified("answers");
        await attempt.save();
        res.json({ success: true, serverNow: new Date() });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to save exam answers" });
    }
});

app.post("/attempt/:attemptId/submit", async (req, res) => {
    try {
        let attempt = await ExamAttempt.findOne({ attemptId: req.params.attemptId });
        if (!attempt) return res.status(404).json({ success: false, message: "Exam attempt was not found" });
        let result = attempt.resultId ? await Result.findById(attempt.resultId) : null;
        if (attempt.status === "active" || !result) {
            const finalized = await finalizeAttempt(attempt, new Date());
            attempt = finalized.attempt;
            result = finalized.result;
        }
        if (!result) return res.status(500).json({ success: false, message: "Unable to finalize exam result" });
        const resultData = result.toObject();
        return res.json({
            success: true,
            resultId: String(result._id),
            score: result.score,
            total: result.totalQuestions,
            percentage: result.percentage,
            remark: result.remark,
            review: result.answersReview || [],
            result: resultData,
            status: attempt.status
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to submit exam" });
    }
});

app.get("/candidate-photo/:resultId", async (req, res) => {
    /* TODO: Protect this route and /results during the security phase. */
    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.resultId)) {
            return res.status(404).json({ success: false, message: "Candidate photo was not found" });
        }
        const result = await Result.findById(req.params.resultId).select("photoId").lean();
        if (!result || !result.photoId) {
            return res.status(404).json({ success: false, message: "Candidate photo was not found" });
        }
        const photo = await CandidatePhoto.findById(result.photoId).select("dataUrl").lean();
        if (!photo) {
            return res.status(404).json({ success: false, message: "Candidate photo was not found" });
        }
        const match = photo.dataUrl.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/);
        if (!match) {
            return res.status(500).json({ success: false, message: "Candidate photo data is invalid" });
        }
        return res.type("image/jpeg").send(Buffer.from(match[1], "base64"));
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Unable to load candidate photo" });
    }
});

function startAttemptExpirySweep() {
    const attemptExpirySweep = setInterval(async () => {
        try {
            const now = new Date();
            const expiredAttempts = await ExamAttempt.find({
                status: "active",
                endsAt: { $lte: new Date(now.getTime() - attemptSubmitGraceMs) }
            }).limit(50);
            for (const attempt of expiredAttempts) {
                await finalizeAttempt(attempt, now);
            }
        } catch (error) {
            console.log(error);
        }
    }, 15000);
    if (typeof attemptExpirySweep.unref === "function") attemptExpirySweep.unref();
}

if (!requiresTestDatabase) startAttemptExpirySweep();

// ---- Exam day (Today) ------------------------------------------------------------
// One request with everything happening today; the admin page polls it every 30 seconds.
function startOfLagosDay(date) {
    const lagosOffsetMs = 60 * 60 * 1000; // West Africa Time, UTC+1, no daylight saving
    const shifted = new Date(date.getTime() + lagosOffsetMs);
    shifted.setUTCHours(0, 0, 0, 0);
    return new Date(shifted.getTime() - lagosOffsetMs);
}

app.get("/admin/exam-day", adminAuth.requireAdmin, async (req, res) => {
    try {
        const now = new Date();
        const dayStart = startOfLagosDay(now);
        const [activeAttempts, startedToday, results, unusedPins, usedPins] = await Promise.all([
            ExamAttempt.find({ status: "active" })
                .select("attemptId candidateName studentKey subject topic startedAt endsAt answers questionIds updatedAt lastSeenAt")
                .lean(),
            ExamAttempt.find({ startedAt: { $gte: dayStart } }).select("subject topic status").lean(),
            Result.find({ createdAt: { $gte: dayStart } })
                .sort({ createdAt: -1 })
                .limit(40)
                .select("candidateName studentKey subject topic score totalQuestions percentage remark createdAt attemptId")
                .lean(),
            Pin.countDocuments({ used: { $ne: true } }),
            Pin.countDocuments({ used: true })
        ]);

        const attemptIds = activeAttempts.map(attempt => attempt.attemptId);
        const resultIds = results.map(result => result._id);
        const resultAttemptIds = [...new Set(results.map(result => result.attemptId).filter(Boolean))];
        const [flagRows, endings] = await Promise.all([
            attemptIds.length
                ? IntegrityEvent.aggregate([
                    { $match: { attemptId: { $in: attemptIds } } },
                    { $group: { _id: "$attemptId", count: { $sum: 1 }, hiddenSeconds: { $sum: "$hiddenSeconds" } } }
                ])
                : [],
            resultIds.length
                ? ExamAttempt.find({ $or: [{ resultId: { $in: resultIds } }, { attemptId: { $in: resultAttemptIds } }] }).select("attemptId resultId status").lean()
                : []
        ]);
        const flagsByAttempt = new Map(flagRows.map(row => [row._id, row]));
        const endingByResult = new Map(endings.map(row => [String(row.resultId), row.status]));
        const endingByAttempt = new Map(endings.map(row => [row.attemptId, row.status]));

        const writing = activeAttempts
            .map(attempt => {
                const flags = flagsByAttempt.get(attempt.attemptId);
                return {
                    attemptId: attempt.attemptId,
                    candidateName: attempt.candidateName,
                    studentKey: attempt.studentKey,
                    subject: attempt.subject,
                    topic: attempt.topic,
                    startedAt: attempt.startedAt,
                    endsAt: attempt.endsAt,
                    remainingSeconds: Math.max(0, Math.round((new Date(attempt.endsAt).getTime() - now.getTime()) / 1000)),
                    answered: Object.keys(attempt.answers || {}).length,
                    total: (attempt.questionIds || []).length,
                    lastActivity: attempt.updatedAt || attempt.startedAt,
                    // When the exam page last checked in; null if it never has (older page version).
                    lastSeenAt: attempt.lastSeenAt || null,
                    flags: flags ? flags.count : 0,
                    hiddenSeconds: flags ? Math.round(flags.hiddenSeconds) : 0
                };
            })
            .sort((a, b) => new Date(a.lastActivity) - new Date(b.lastActivity));

        // Counts for each exam (subject + topic) started today.
        const groups = new Map();
        const groupFor = (subject, topic) => {
            const key = `${subject}\u0000${topic}`;
            if (!groups.has(key)) groups.set(key, { subject, topic, started: 0, writing: 0, submitted: 0 });
            return groups.get(key);
        };
        for (const attempt of startedToday) {
            const group = groupFor(attempt.subject, attempt.topic);
            group.started += 1;
            if (attempt.status !== "active") group.submitted += 1;
        }
        for (const attempt of writing) groupFor(attempt.subject, attempt.topic).writing += 1;

        res.json({
            success: true,
            now,
            pins: { unused: unusedPins, used: usedPins },
            exams: [...groups.values()].sort((a, b) => b.writing - a.writing || b.started - a.started),
            writing,
            submitted: results.map(result => ({
                resultId: String(result._id),
                candidateName: result.candidateName,
                studentKey: result.studentKey,
                subject: result.subject,
                topic: result.topic,
                score: result.score,
                totalQuestions: result.totalQuestions,
                percentage: result.percentage,
                remark: result.remark,
                submittedAt: result.createdAt,
                // "expired" means time ran out and the server submitted it automatically.
                endedBy: (endingByAttempt.get(result.attemptId) || endingByResult.get(String(result._id))) === "expired" ? "time" : "candidate"
            }))
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to load today's exam activity" });
    }
});

// "Submit now": mark the answers this candidate has saved and end their exam.
app.post("/admin/attempts/:attemptId/submit", adminAuth.requireAdmin, async (req, res) => {
    try {
        const attempt = await ExamAttempt.findOne({ attemptId: req.params.attemptId });
        if (!attempt) return res.status(404).json({ success: false, message: "This exam attempt no longer exists" });
        if (attempt.status !== "active") {
            return res.json({ success: true, alreadySubmitted: true, resultId: attempt.resultId ? String(attempt.resultId) : null });
        }
        const finalized = await finalizeAttempt(attempt, new Date());
        console.log(`Admin submitted exam attempt ${attempt.attemptId}`);
        // A multi-subject exam has one result per subject: report the combined score.
        const parts = await Result.find({ attemptId: attempt.attemptId }).select("score totalQuestions").lean();
        const scored = parts.length ? parts : (finalized.result ? [finalized.result] : []);
        res.json({
            success: true,
            alreadySubmitted: false,
            resultId: finalized.result ? String(finalized.result._id) : null,
            score: scored.reduce((sum, part) => sum + (Number(part.score) || 0), 0),
            total: scored.reduce((sum, part) => sum + (Number(part.totalQuestions) || 0), 0)
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to submit this exam" });
    }
});

app.get("/exam-config", async (req, res) => {
    try {
        const configs = await ExamConfig.find().sort({ subject: 1, topic: 1 });
        res.json(configs);
    } catch (error) {
        console.log(error);
        res.json([]);
    }
});

app.get("/exam-config/:subject", async (req, res) => {
    try {
        const subject = req.params.subject || "";
        const config = await ExamConfig.findOne({ subject, topic: "" }).sort({ createdAt: -1 });

        if (!config) {
            return res.json({
                durationMinutes: 30,
                graceSeconds: 10,
                maxFlagsBeforeAutoSubmit: 0,
                showWarnings: true,
                subject,
                topic: ""
            });
        }

        res.json({
            ...config.toObject(),
            graceSeconds: Number(config.graceSeconds ?? 10),
            maxFlagsBeforeAutoSubmit: Number(config.maxFlagsBeforeAutoSubmit ?? 0),
            showWarnings: config.showWarnings !== false,
            durationMinutes: Number(config.durationMinutes ?? 30)
        });
    } catch (error) {
        console.log(error);
        res.json({ durationMinutes: 30, graceSeconds: 10, maxFlagsBeforeAutoSubmit: 0, showWarnings: true });
    }
});

app.get("/exam-config/:subject/:topic", async (req, res) => {
    try {
        const subject = req.params.subject || "";
        const topic = req.params.topic || "";

        let config = await ExamConfig.findOne({ subject, topic }).sort({ createdAt: -1 });

        if (!config) {
            config = await ExamConfig.findOne({ subject, topic: "" }).sort({ createdAt: -1 });
        }

        if (!config) {
            return res.json({
                durationMinutes: 30,
                graceSeconds: 10,
                maxFlagsBeforeAutoSubmit: 0,
                showWarnings: true,
                subject,
                topic
            });
        }

        res.json({
            ...config.toObject(),
            graceSeconds: Number(config.graceSeconds ?? 10),
            maxFlagsBeforeAutoSubmit: Number(config.maxFlagsBeforeAutoSubmit ?? 0),
            showWarnings: config.showWarnings !== false,
            durationMinutes: Number(config.durationMinutes ?? 30)
        });
    } catch (error) {
        console.log(error);
        res.json({ durationMinutes: 30, graceSeconds: 10, maxFlagsBeforeAutoSubmit: 0, showWarnings: true });
    }
});

app.post("/exam-config", adminAuth.requireAdmin, async (req, res) => {
    try {
        const { subject, topic = "", durationMinutes, graceSeconds, maxFlagsBeforeAutoSubmit, showWarnings } = req.body || {};

        if (!subject || !durationMinutes || Number(durationMinutes) < 1) {
            return res.status(400).json({
                success: false,
                message: "Subject and a valid duration are required"
            });
        }

        const normalizedDuration = Number(durationMinutes);
        const normalizedGraceSeconds = Number.isFinite(Number(graceSeconds)) ? Number(graceSeconds) : 10;
        const normalizedMaxFlags = Number.isFinite(Number(maxFlagsBeforeAutoSubmit)) ? Number(maxFlagsBeforeAutoSubmit) : 0;
        const normalizedShowWarnings = typeof showWarnings === "boolean" ? showWarnings : true;

        const config = await ExamConfig.findOneAndUpdate(
            { subject, topic },
            {
                subject,
                topic,
                durationMinutes: normalizedDuration,
                graceSeconds: Math.max(0, Math.min(normalizedGraceSeconds, 86400)),
                maxFlagsBeforeAutoSubmit: Math.max(0, Math.min(normalizedMaxFlags, 1000)),
                showWarnings: normalizedShowWarnings
            },
            {
                upsert: true,
                new: true,
                setDefaultsOnInsert: true
            }
        );

        res.json({
            success: true,
            config
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

app.put("/exam-config/:id", adminAuth.requireAdmin, async (req, res) => {
    try {
        const { subject, topic = "", durationMinutes } = req.body || {};

        if (!subject || !durationMinutes || Number(durationMinutes) < 1) {
            return res.status(400).json({
                success: false,
                message: "Subject and a valid duration are required"
            });
        }

        const config = await ExamConfig.findByIdAndUpdate(
            req.params.id,
            {
                subject,
                topic,
                durationMinutes: Number(durationMinutes)
            },
            { new: true }
        );

        if (!config) {
            return res.status(404).json({
                success: false,
                message: "Exam configuration not found"
            });
        }

        res.json({
            success: true,
            config
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

app.delete("/exam-config/:id", adminAuth.requireAdmin, async (req, res) => {
    try {
        const config = await ExamConfig.findByIdAndDelete(req.params.id);

        if (!config) {
            return res.status(404).json({
                success: false,
                message: "Exam configuration not found"
            });
        }

        res.json({
            success: true
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

app.post("/add-question", adminAuth.requireAdmin, async (req, res) => {

    try {

        const newQuestion = new Question(req.body);

        await newQuestion.save();

        res.json({
            success: true
        });

    } catch (error) {

        console.log(error);

        res.json({
            success: false
        });

    }

});

app.post("/update-question/:id", adminAuth.requireAdmin, async (req, res) => {

    try {

        await Question.findByIdAndUpdate(
            req.params.id,
            req.body
        );

        res.json({
            success: true
        });

    } catch (error) {

        console.log(error);

        res.json({
            success: false
        });

    }

});

app.delete("/delete-question/:id", adminAuth.requireAdmin, async (req, res) => {

    try {

        await Question.findByIdAndDelete(req.params.id);

        res.json({
            success: true
        });

    } catch (error) {

        console.log(error);

        res.json({
            success: false
        });

    }

});

app.delete("/delete-questions", adminAuth.requireAdmin, async (req, res) => {

    try {

        const ids = Array.isArray(req.body.ids) ? req.body.ids : [];

        if (ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No question IDs provided"
            });
        }

        const result = await Question.deleteMany({ _id: { $in: ids } });

        res.json({
            success: true,
            deletedCount: result.deletedCount
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            success: false
        });

    }

});

app.get("/subject-topics/:subject", async (req, res) => {

    try {

        const subject = req.params.subject;

        const questions = await Question.find({
            subject: subject
        });

        const topics = [
            ...new Set(
                questions.map(q => q.topic)
            )
        ];

        res.json(
            topics.map(topic => ({ topic }))
        );

    } catch (error) {

        console.log(error);

        res.json([]);

    }

});

app.post("/bulk-upload", adminAuth.requireAdmin, excelUpload.single("file"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "Choose an Excel file to upload." });
        }

        const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = sheet ? XLSX.utils.sheet_to_json(sheet) : [];

        // Check every row first: the file is saved completely or not at all.
        const { questions, errors } = validateQuestionRows(rows);
        if (errors.length) {
            return res.status(400).json({
                success: false,
                message: `Nothing was uploaded. Fix these rows and upload the file again:\n${errors.join("\n")}`,
                errors
            });
        }

        // Questions already in the bank are not added again; only their difficulty and explanation are updated.
        const subjects = [...new Set(questions.map(question => question.subject))];
        const existing = await Question.find(
            { subject: { $in: subjects } },
            { subject: 1, question: 1, optionA: 1, optionB: 1, optionC: 1, optionD: 1 }
        ).lean();
        const { fresh, updates, unchanged } = splitNewAndExisting(questions, existing);
        if (fresh.length) await Question.insertMany(fresh, { ordered: true });
        if (updates.length) await Question.bulkWrite(updates, { ordered: false });
        res.json({ success: true, count: fresh.length, updated: updates.length, unchanged });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Unable to read or save this file. Check that it is an Excel (.xlsx) file with the usual column names."
        });
    }
});

// PINs are created on the server with a secure random generator: 8 digits, never repeating an existing PIN.
const PIN_DIGITS = 8;

async function generateUniquePin() {
    for (let attempt = 0; attempt < 20; attempt += 1) {
        const pin = String(crypto.randomInt(10 ** (PIN_DIGITS - 1), 10 ** PIN_DIGITS));
        if (!await Pin.exists({ pin })) return pin;
    }
    throw new Error("Unable to create a unique PIN");
}

app.post("/save-pin", adminAuth.requireAdmin, async (req, res) => {
    try {
        const pin = await generateUniquePin();
        await new Pin({ pin }).save();
        res.json({ success: true, pin });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to create a PIN" });
    }
});

app.get("/get-pin", adminAuth.requireAdmin, async (req, res) => {

    try {

        const pins = await Pin.find();

        res.json({
            pins
        });

    } catch (error) {

        console.log(error);

        res.json({
            pins: []
        });

    }

});

app.post("/use-pin", createUsePinHandler(Pin));

function normalizeStudentKey(value) {
    return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
}

function validateIntegrityEvent(req, res, next) {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return res.status(400).json({ success: false, message: "A JSON object is required" });
    }

    const allowedKeys = new Set(["studentKey", "candidateName", "subject", "topic", "type", "hiddenSeconds", "clientTimestamp", "userAgent", "attemptId"]);
    if (Object.keys(body).some(key => !allowedKeys.has(key))) {
        return res.status(400).json({ success: false, message: "Unknown integrity fields are not allowed" });
    }

    if (typeof body.studentKey !== "string" || !body.studentKey.trim() || body.studentKey.length > 200) {
        return res.status(400).json({ success: false, message: "studentKey must be a valid string" });
    }
    if (body.type !== "hidden_return") {
        return res.status(400).json({ success: false, message: "Unsupported integrity event type" });
    }
    if (typeof body.hiddenSeconds !== "number" || !Number.isFinite(body.hiddenSeconds) || body.hiddenSeconds < 0 || body.hiddenSeconds > 86400) {
        return res.status(400).json({ success: false, message: "hiddenSeconds must be a number between 0 and 86400" });
    }

    const stringLimits = { candidateName: 200, subject: 200, topic: 200, userAgent: 500, attemptId: 100 };
    for (const [field, maxLength] of Object.entries(stringLimits)) {
        if (typeof body[field] !== "undefined" && (typeof body[field] !== "string" || body[field].length > maxLength)) {
            return res.status(400).json({ success: false, message: `${field} must be a string no longer than ${maxLength} characters` });
        }
    }

    const now = Date.now();
    let clientTimestamp = now;
    if (typeof body.clientTimestamp === "number" && Number.isFinite(body.clientTimestamp)) {
        if (body.clientTimestamp >= now - 86400000 && body.clientTimestamp <= now) {
            clientTimestamp = body.clientTimestamp;
        }
    } else if (typeof body.clientTimestamp === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(body.clientTimestamp)) {
        const parsedTimestamp = Date.parse(body.clientTimestamp);
        if (Number.isFinite(parsedTimestamp) && parsedTimestamp >= now - 86400000 && parsedTimestamp <= now) {
            clientTimestamp = parsedTimestamp;
        }
    }

    req.integrityEvent = {
        studentKey: normalizeStudentKey(body.studentKey),
        candidateName: body.candidateName || "",
        attemptId: body.attemptId || undefined,
        subject: body.subject || "",
        topic: body.topic || "",
        type: body.type,
        hiddenSeconds: body.hiddenSeconds,
        clientTimestamp,
        userAgent: body.userAgent || req.headers["user-agent"] || ""
    };
    next();
}

function enforceIntegrityRateLimit(req, res, next) {
    const studentKey = req.integrityEvent.studentKey;
    const key = `${clientIp(req)}:${studentKey}`;
    const now = Date.now();
    const cutoff = now - integrityRateWindowMs;
    const recent = (integrityIpBuckets.get(key) || []).filter(timestamp => timestamp > cutoff);
    if (recent.length >= integrityRateLimit) {
        integrityIpBuckets.set(key, recent);
        return res.status(429).json({ success: false, message: "Too many integrity events" });
    }
    recent.push(now);
    integrityIpBuckets.set(key, recent);
    next();
}

app.post("/integrity-event", validateIntegrityEvent, enforceIntegrityRateLimit, async (req, res) => {
    try {
        const event = new IntegrityEvent({
            ...req.integrityEvent,
            serverTimestamp: Date.now()
        });
        await event.save();
        res.json({ success: true, id: event._id });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get("/integrity-events", adminAuth.requireAdmin, async (req, res) => {
    try {
        const { student, subject } = req.query || {};
        const filters = {};
        if (student) {
            filters.studentKey = normalizeStudentKey(student);
        }
        if (subject) {
            filters.subject = String(subject).slice(0, 200);
        }

        const items = await IntegrityEvent.find(filters)
            .sort({ serverTimestamp: -1 })
            .limit(200)
            .lean();

        res.json(items.map(item => ({
            _id: item._id,
            studentKey: item.studentKey,
            candidateName: item.candidateName || "",
            attemptId: item.attemptId || undefined,
            subject: item.subject || "",
            topic: item.topic || "",
            type: item.type,
            hiddenSeconds: item.hiddenSeconds,
            clientTimestamp: item.clientTimestamp,
            serverTimestamp: item.serverTimestamp,
            userAgent: item.userAgent || ""
        })));
    } catch (error) {
        console.log(error);
        res.json([]);
    }
});

// Results are created only by the server when an exam attempt is submitted (see finalizeAttempt).
// The old open "/save-result" endpoint was removed because it let anyone create results.

app.get("/results/:studentKey", async (req, res) => {

    try {

        // Signed-in students get their own results; typed names follow the login-mode rules (student-identity.js).
        res.set("Cache-Control", "no-store");
        const identity = await studentIdentity.resolve(req, req.params.studentKey);
        if (!identity.ok) return res.status(identity.status).json({ success: false, message: identity.message });
        const studentKey = identity.studentKey;

        const results = await Result.find({ studentKey })
            .sort({ createdAt: -1, _id: -1 })
            .lean();

        res.json(await fillMissingExplanations(results, Question));

    } catch (error) {

        console.log(error);

        res.json([]);

    }

});

// Signed-in students see only their own results, found from their sign-in.
app.get("/student/results", studentAuth.requireStudent, async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
        const studentKey = normalizeStudentKey(req.student.fullName);
        const results = await Result.find({ studentKey })
            .sort({ createdAt: -1, _id: -1 })
            .lean();
        res.json({
            success: true,
            student: { fullName: req.student.fullName, class: req.student.class, registrationNumber: req.student.registrationNumber },
            results: await fillMissingExplanations(results, Question)
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Unable to load your results right now." });
    }
});

app.get("/results", adminAuth.requireAdmin, async (req, res) => {

    try {

        const results = await Result.find().sort({ createdAt: -1, _id: -1 });

        res.json(results);

    } catch (error) {

        console.log(error);

        res.json([]);

    }

});



// Deleting results also removes the finished exam attempt behind them (and its integrity
// flags) once none of its results are left, so test sittings disappear from Exam day too.
// Attempts still in progress are never touched.
async function removeAttemptsForDeletedResults(deletedResults) {
    const attemptIds = new Set(deletedResults.map(result => result.attemptId).filter(Boolean));
    const resultIds = deletedResults.map(result => result._id);
    if (resultIds.length) {
        const linked = await ExamAttempt.find({ resultId: { $in: resultIds } }).select("attemptId").lean();
        linked.forEach(attempt => attemptIds.add(attempt.attemptId));
    }
    let removed = 0;
    for (const attemptId of attemptIds) {
        if (await Result.exists({ attemptId })) continue; // another subject of the same sitting remains
        const deleted = await ExamAttempt.deleteOne({ attemptId, status: { $ne: "active" } });
        if (deleted.deletedCount) {
            removed += 1;
            await IntegrityEvent.deleteMany({ attemptId });
        }
    }
    return removed;
}

app.delete("/delete-result/:id", adminAuth.requireAdmin, async (req, res) => {

    try {

        const deleted = await Result.findByIdAndDelete(req.params.id).select("attemptId").lean();
        if (deleted) await removeAttemptsForDeletedResults([deleted]);

        res.json({
            success: true
        });

    } catch (error) {

        console.log(error);

        res.json({
            success: false
        });

    }

});

app.delete("/delete-results", adminAuth.requireAdmin, async (req, res) => {

    try {

        const ids = Array.isArray(req.body.ids) ? req.body.ids : [];

        if (ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No result IDs provided"
            });
        }

        const toDelete = await Result.find({ _id: { $in: ids } }).select("attemptId").lean();
        const result = await Result.deleteMany({ _id: { $in: ids } });
        await removeAttemptsForDeletedResults(toDelete);

        res.json({
            success: true,
            deletedCount: result.deletedCount
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            success: false
        });

    }

});
app.get("/all-pins", adminAuth.requireAdmin, async (req, res) => {

    try {

        const pins = await Pin.find().sort({_id: -1});

        res.json(pins);

    } catch (error) {

        console.log(error);

        res.json([]);

    }

});

app.get("/pin-stats", adminAuth.requireAdmin, async (req, res) => {

    try {

        const total = await Pin.countDocuments();

        const used = await Pin.countDocuments({
            used: true
        });

        const unused = await Pin.countDocuments({
            used: false
        });

        res.json({
            total,
            used,
            unused
        });

    } catch (error) {

        console.log(error);

        res.json({
            total: 0,
            used: 0,
            unused: 0
        });

    }

});

app.delete("/delete-pin/:id", adminAuth.requireAdmin, async (req, res) => {

    try {

        await Pin.findByIdAndDelete(req.params.id);

        res.json({
            success: true
        });

    } catch (error) {

        console.log(error);

        res.json({
            success: false
        });

    }

});

app.delete("/clear-used-pins", adminAuth.requireAdmin, async (req, res) => {

    try {

        await Pin.deleteMany({
            used: true
        });

        res.json({
            success: true
        });

    } catch (error) {

        console.log(error);

        res.json({
            success: false
        });

    }

});

app.post(
  "/upload-image",
  adminAuth.requireAdmin,
  upload.single("image"),
  async (req, res) => {

    try {

      if (!req.file) {
        return res.status(400).json({
          success: false
        });
      }

      const result = await cloudinary.uploader.upload(
        req.file.path,
        {
          folder: "gracelight-cbt"
        }
      );

      res.json({
        success: true,
        url: result.secure_url
      });

    } catch (error) {

      console.log(error);

      res.status(500).json({
        success: false
      });

    } finally {
      // The picture is on Cloudinary now; do not leave a copy in the public uploads folder.
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    }

  }
);

const PORT = process.env.PORT || 3000;

function listen() {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

if (requiresTestDatabase) {
    databaseReady.then(ready => {
        if (!ready) process.exit(1);
        startAttemptExpirySweep();
        listen();
    });
} else {
    listen();
}
