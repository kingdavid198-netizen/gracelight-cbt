// AI Tutor routes. Students (signed in) ask questions and spend credits; the admin sets prices, makes PINs and sees sales.

const tutor = require("./tutor");

const PIN_TRIES_PER_HOUR = 10;
const MAX_PINS_PER_BATCH = 500;

function registerTutorRoutes(app, {
    studentAuth, adminAuth, Student, GameSetting, TutorWallet, TutorLedger, TutorPin, TutorPayment,
    databaseReady, env = process.env, fetchImpl = (...args) => fetch(...args), now = () => new Date(), cacheMs = 5000
}) {
    const busy = new Set();
    const pinFails = new Map();
    let cached = null;
    let cachedAt = 0;

    const aiReady = () => Boolean(tutor.pickProvider(env));
    const paystackReady = () => Boolean(env.PAYSTACK_SECRET_KEY);

    async function getSettings(fresh = false) {
        const t = Date.now();
        if (!fresh && cached && t - cachedAt < cacheMs) return cached;
        try {
            const doc = await GameSetting.findOne({ key: tutor.SETTINGS_KEY }).lean();
            cached = tutor.normalize(doc ? doc.value : null);
        } catch (error) {
            console.log("Unable to load tutor settings:", error.message);
            cached = cached || tutor.defaults();
        }
        cachedAt = t;
        return cached;
    }

    function fail(res, status, message, extra = {}) {
        return res.status(status).json({ success: false, message, ...extra });
    }

    async function signedInStudent(req, res) {
        if (!await databaseReady) {
            fail(res, 503, "The tutor is unavailable right now. Please try again shortly.");
            return null;
        }
        const student = await studentAuth.currentStudent(req);
        if (!student) {
            fail(res, 401, "Please sign in with your registration number to use the AI tutor.", { signIn: true });
            return null;
        }
        return student;
    }

    // The student's wallet, created with the free credits the first time.
    async function walletFor(studentId) {
        const existing = await TutorWallet.findOne({ student: studentId }).lean();
        if (existing) return existing;
        const { freeCredits } = await getSettings();
        try {
            const created = await TutorWallet.create({ student: studentId, balance: freeCredits });
            if (freeCredits > 0) await TutorLedger.create({ student: studentId, change: freeCredits, kind: "free" });
            return created.toObject ? created.toObject() : created;
        } catch (error) {
            if (error && error.code === 11000) return TutorWallet.findOne({ student: studentId }).lean();
            throw error;
        }
    }

    async function addCredits(studentId, credits, kind, ref = "") {
        await walletFor(studentId);
        const wallet = await TutorWallet.findOneAndUpdate({ student: studentId }, { $inc: { balance: credits } }, { new: true }).lean();
        await TutorLedger.create({ student: studentId, change: credits, kind, ref });
        return wallet.balance;
    }

    async function usedToday(studentId) {
        return TutorLedger.countDocuments({ student: studentId, kind: "use", createdAt: { $gte: tutor.startOfNigeriaDay(now()) } });
    }

    function siteUrl(req) {
        const configured = String(env.SITE_URL || "").replace(/\/+$/, "");
        return configured || `https://${req.get ? req.get("host") : "gracelight-cbt.onrender.com"}`;
    }

    // Checks a Paystack payment and adds the credits once. Returns the payment as it ends up.
    async function confirmPayment(reference) {
        const payment = await TutorPayment.findOne({ reference }).lean();
        if (!payment) return null;
        if (payment.status !== "pending") return payment;
        let data;
        try {
            data = await tutor.paystackRequest({ secretKey: env.PAYSTACK_SECRET_KEY, path: `/transaction/verify/${encodeURIComponent(reference)}`, fetchImpl });
        } catch (error) {
            console.log(error.message);
            return payment;
        }
        if (data.status === "success" && Number(data.amount) === payment.amountKobo && String(data.currency || "NGN") === "NGN") {
            const claimed = await TutorPayment.findOneAndUpdate(
                { reference, status: "pending" },
                { $set: { status: "paid", paidAt: now() } },
                { new: true }
            ).lean();
            if (claimed) await addCredits(payment.student, payment.credits, "paystack", reference);
            return claimed || TutorPayment.findOne({ reference }).lean();
        }
        if (data.status === "failed" || data.status === "reversed") {
            return (await TutorPayment.findOneAndUpdate({ reference, status: "pending" }, { $set: { status: "failed" } }, { new: true }).lean()) || payment;
        }
        return payment;
    }

    // Payments from the last day that Paystack hasn't confirmed to us yet (for example the student closed the
    // page before coming back, and the webhook goes to the other GraceLight site). Checked when the tutor opens.
    async function confirmRecentPayments(studentId) {
        if (!paystackReady()) return;
        const since = new Date(now().getTime() - 24 * 60 * 60 * 1000);
        const pending = await TutorPayment.find({ student: studentId, status: "pending", createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(3).lean();
        for (const payment of pending) await confirmPayment(payment.reference);
    }

    // ---------- student ----------
    app.get("/tutor/status", async (req, res) => {
        res.set("Cache-Control", "no-store");
        try {
            const settings = await getSettings();
            const student = await signedInStudent(req, res);
            if (!student) return;
            await confirmRecentPayments(student.id);
            const wallet = await walletFor(student.id);
            res.json({
                success: true,
                student: { name: student.fullName },
                enabled: settings.enabled,
                ready: aiReady(),
                balance: wallet.balance,
                usedToday: await usedToday(student.id),
                dailyLimit: settings.dailyLimit,
                bundles: settings.bundles,
                paystack: paystackReady()
            });
        } catch (error) {
            console.log(error);
            fail(res, 500, "Unable to load the tutor right now.");
        }
    });

    app.post("/tutor/ask", async (req, res) => {
        res.set("Cache-Control", "no-store");
        let student;
        let charged = false;
        try {
            const settings = await getSettings();
            student = await signedInStudent(req, res);
            if (!student) return;
            if (!settings.enabled) return fail(res, 403, "The AI tutor is switched off for now. Please check back later.");
            if (!aiReady()) return fail(res, 503, "The AI tutor is not set up yet. Please check back later.");
            const built = tutor.buildMessages(req.body && req.body.history, req.body && req.body.message);
            if (built.error) return fail(res, 400, built.error);
            if (busy.has(student.id)) {
                student = null; // not ours to clear
                return fail(res, 429, "Please wait for the tutor to finish the last answer.");
            }
            busy.add(student.id);
            await walletFor(student.id);
            if (await usedToday(student.id) >= settings.dailyLimit) {
                return fail(res, 429, `You've reached today's limit of ${settings.dailyLimit} questions. You can ask more tomorrow.`);
            }
            const wallet = await TutorWallet.findOneAndUpdate(
                { student: student.id, balance: { $gte: 1 } },
                { $inc: { balance: -1 } },
                { new: true }
            ).lean();
            if (!wallet) return fail(res, 402, "You have no tutor credits left. Buy credits or enter a PIN to continue.", { noCredits: true });
            charged = true;
            const ai = tutor.pickProvider(env, settings.provider);
            const reply = await tutor.askTutor({ provider: ai.provider, apiKey: ai.apiKey, model: ai.model, messages: built.messages, fetchImpl });
            await TutorLedger.create({ student: student.id, change: -1, kind: "use" });
            charged = false;
            res.json({ success: true, reply, balance: wallet.balance });
        } catch (error) {
            console.log(error.message || error);
            if (charged && student) {
                // The answer failed: give the credit back.
                await TutorWallet.updateOne({ student: student.id }, { $inc: { balance: 1 } }).catch(() => {});
            }
            fail(res, 502, "The tutor couldn't answer just now. Your credit was not used. Please try again.");
        } finally {
            if (student) busy.delete(student.id);
        }
    });

    app.post("/tutor/redeem", async (req, res) => {
        res.set("Cache-Control", "no-store");
        try {
            const student = await signedInStudent(req, res);
            if (!student) return;
            const t = Date.now();
            const fails = (pinFails.get(student.id) || []).filter(at => t - at < 60 * 60 * 1000);
            if (fails.length >= PIN_TRIES_PER_HOUR) return fail(res, 429, "Too many wrong PINs. Please wait an hour and try again.");
            const code = tutor.normalizePin(req.body && req.body.pin);
            const pin = code ? await TutorPin.findOneAndUpdate(
                { code, usedBy: null },
                { $set: { usedBy: student.id, usedByName: student.fullName, usedAt: now() } },
                { new: true }
            ).lean() : null;
            if (!pin) {
                pinFails.set(student.id, [...fails, t]);
                const used = code ? await TutorPin.exists({ code }) : null;
                return fail(res, 400, used ? "This PIN has already been used." : "That PIN is not correct. Check it and try again.");
            }
            const balance = await addCredits(student.id, pin.credits, "pin", pin.code);
            res.json({ success: true, added: pin.credits, balance });
        } catch (error) {
            console.log(error);
            fail(res, 500, "Unable to use the PIN right now.");
        }
    });

    app.post("/tutor/pay/start", async (req, res) => {
        res.set("Cache-Control", "no-store");
        try {
            const settings = await getSettings();
            const student = await signedInStudent(req, res);
            if (!student) return;
            if (!paystackReady()) return fail(res, 503, "Online payment is not available yet. Please buy a PIN from the school.");
            const bundle = settings.bundles[Number(req.body && req.body.bundle)];
            if (!bundle) return fail(res, 400, "Choose a credit bundle.");
            const email = tutor.validEmail(req.body && req.body.email);
            if (!email) return fail(res, 400, "Enter a valid email address for your Paystack receipt.");
            const reference = tutor.newPaymentReference();
            const amountKobo = bundle.price * 100;
            await TutorPayment.create({ reference, student: student.id, studentName: student.fullName, email, credits: bundle.credits, amountKobo });
            const data = await tutor.paystackRequest({
                secretKey: env.PAYSTACK_SECRET_KEY,
                path: "/transaction/initialize",
                method: "POST",
                fetchImpl,
                body: {
                    email, amount: amountKobo, currency: "NGN", reference,
                    callback_url: `${siteUrl(req)}/tutor.html`,
                    metadata: { purpose: "tutor-credits", credits: bundle.credits, student: student.fullName }
                }
            });
            res.json({ success: true, url: data.authorization_url, reference });
        } catch (error) {
            console.log(error.message || error);
            fail(res, 502, "Unable to start the payment. Please try again.");
        }
    });

    app.get("/tutor/pay/verify", async (req, res) => {
        res.set("Cache-Control", "no-store");
        try {
            const student = await signedInStudent(req, res);
            if (!student) return;
            const reference = String(req.query.reference || "").slice(0, 64);
            const found = await TutorPayment.findOne({ reference }).lean();
            if (!found || String(found.student) !== String(student.id)) return fail(res, 404, "Payment not found.");
            const payment = paystackReady() ? await confirmPayment(reference) : found;
            const wallet = await walletFor(student.id);
            res.json({ success: true, status: payment.status, credits: payment.credits, balance: wallet.balance });
        } catch (error) {
            console.log(error);
            fail(res, 500, "Unable to check the payment right now.");
        }
    });

    // ---------- admin ----------
    app.get("/admin/tutor", adminAuth.requireAdmin, async (req, res) => {
        res.set("Cache-Control", "no-store");
        try {
            const settings = await getSettings(true);
            const today = tutor.startOfNigeriaDay(now());
            const monthAgo = new Date(now().getTime() - 30 * 24 * 60 * 60 * 1000);
            const [usedTodayCount, used30, sales, recentPayments, batches, studentsUsing] = await Promise.all([
                TutorLedger.countDocuments({ kind: "use", createdAt: { $gte: today } }),
                TutorLedger.countDocuments({ kind: "use", createdAt: { $gte: monthAgo } }),
                TutorPayment.aggregate([{ $match: { status: "paid" } }, { $group: { _id: null, count: { $sum: 1 }, kobo: { $sum: "$amountKobo" } } }]),
                TutorPayment.find({ status: { $in: ["paid", "failed"] } }).sort({ createdAt: -1 }).limit(30).lean(),
                TutorPin.aggregate([
                    { $group: { _id: "$batch", label: { $first: "$label" }, credits: { $first: "$credits" }, total: { $sum: 1 },
                        used: { $sum: { $cond: [{ $ne: ["$usedBy", null] }, 1, 0] } }, createdAt: { $min: "$createdAt" } } },
                    { $sort: { createdAt: -1 } },
                    { $limit: 30 }
                ]),
                TutorWallet.countDocuments({})
            ]);
            res.json({
                success: true,
                settings,
                defaults: tutor.defaults(),
                ready: { ai: aiReady(), aiName: aiReady() ? tutor.pickProvider(env, settings.provider).name : "", providers: tutor.providerList(env), paystack: paystackReady() },
                stats: {
                    usedToday: usedTodayCount,
                    used30Days: used30,
                    students: studentsUsing,
                    salesCount: sales[0] ? sales[0].count : 0,
                    salesNaira: sales[0] ? Math.round(sales[0].kobo / 100) : 0
                },
                payments: recentPayments.map(p => ({
                    reference: p.reference, studentName: p.studentName, email: p.email, credits: p.credits,
                    naira: Math.round(p.amountKobo / 100), status: p.status, date: p.paidAt || p.createdAt
                })),
                batches: batches.map(b => ({ batch: b._id, label: b.label, credits: b.credits, total: b.total, used: b.used, createdAt: b.createdAt }))
            });
        } catch (error) {
            console.log(error);
            fail(res, 500, "Unable to load the tutor settings.");
        }
    });

    app.put("/admin/tutor", adminAuth.requireAdmin, async (req, res) => {
        try {
            const enabled = req.body && req.body.enabled !== false;
            const result = tutor.validate(req.body);
            if (result.error) return fail(res, 400, result.error);
            const settings = { ...result.settings, enabled };
            await GameSetting.findOneAndUpdate({ key: tutor.SETTINGS_KEY }, { $set: { value: settings } }, { upsert: true, new: true });
            cached = settings;
            cachedAt = Date.now();
            res.json({ success: true, settings });
        } catch (error) {
            console.log(error);
            fail(res, 500, "Unable to save the tutor settings.");
        }
    });

    app.post("/admin/tutor/pins", adminAuth.requireAdmin, async (req, res) => {
        try {
            const count = Number(req.body && req.body.count);
            const credits = Number(req.body && req.body.credits);
            const label = String((req.body && req.body.label) || "").trim().slice(0, 60);
            if (!Number.isInteger(count) || count < 1 || count > MAX_PINS_PER_BATCH) return fail(res, 400, `Make between 1 and ${MAX_PINS_PER_BATCH} PINs at a time.`);
            if (!Number.isInteger(credits) || credits < 1 || credits > 10000) return fail(res, 400, "Credits per PIN must be a whole number from 1 to 10,000.");
            const batch = `B${now().toISOString().slice(0, 10).replace(/-/g, "")}-${tutor.newPaymentReference().slice(4, 10).toUpperCase()}`;
            const codes = new Set();
            while (codes.size < count) codes.add(tutor.newPinCode());
            const createdAt = now();
            const docs = [...codes].map(code => ({ code, credits, batch, label, createdAt }));
            await TutorPin.insertMany(docs, { ordered: false });
            res.json({ success: true, batch, credits, label, codes: [...codes] });
        } catch (error) {
            console.log(error);
            fail(res, 500, "Unable to make the PINs. Please try again.");
        }
    });

    app.get("/admin/tutor/pins", adminAuth.requireAdmin, async (req, res) => {
        res.set("Cache-Control", "no-store");
        try {
            const batch = String(req.query.batch || "").slice(0, 40);
            const pins = await TutorPin.find({ batch }).sort({ code: 1 }).lean();
            res.json({ success: true, pins: pins.map(p => ({ code: p.code, credits: p.credits, label: p.label, used: Boolean(p.usedBy), usedByName: p.usedByName, usedAt: p.usedAt })) });
        } catch (error) {
            console.log(error);
            fail(res, 500, "Unable to load the PINs.");
        }
    });

    // Give a student credits directly (for example a prize, or after a bank transfer).
    app.post("/admin/tutor/give", adminAuth.requireAdmin, async (req, res) => {
        try {
            const credits = Number(req.body && req.body.credits);
            if (!Number.isInteger(credits) || credits < 1 || credits > 10000) return fail(res, 400, "Credits must be a whole number from 1 to 10,000.");
            const registrationNumber = String((req.body && req.body.registrationNumber) || "").trim().toUpperCase().replace(/\s+/g, " ");
            const student = registrationNumber ? await Student.findOne({ registrationNumber }).lean() : null;
            if (!student) return fail(res, 404, "No student has that registration number.");
            const balance = await addCredits(student._id, credits, "admin", "admin");
            res.json({ success: true, studentName: student.fullName, balance });
        } catch (error) {
            console.log(error);
            fail(res, 500, "Unable to give credits right now.");
        }
    });

    return { confirmPayment };
}

// Paystack's webhook needs the raw body to check its signature, so it is registered before express.json().
function registerTutorWebhook(app, { express, env = process.env, confirmPaymentRef }) {
    app.post("/tutor/paystack/webhook", express.raw({ type: "*/*", limit: "200kb" }), async (req, res) => {
        const secret = env.PAYSTACK_SECRET_KEY;
        const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from("");
        if (!tutor.validPaystackSignature(raw, req.get("x-paystack-signature"), secret)) return res.sendStatus(401);
        res.sendStatus(200); // answer quickly; Paystack retries if it doesn't hear back
        try {
            const event = JSON.parse(raw.toString("utf8"));
            const reference = event && event.data && event.data.reference;
            if (event.event === "charge.success" && typeof reference === "string" && reference.startsWith("GLT-") && confirmPaymentRef.current) {
                await confirmPaymentRef.current(reference);
            }
        } catch (error) {
            console.log("Paystack webhook:", error.message);
        }
    });
}

module.exports = { registerTutorRoutes, registerTutorWebhook };
