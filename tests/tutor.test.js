const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const tutor = require("../tutor");
const { registerTutorRoutes, registerTutorWebhook } = require("../tutor-routes");

// ---------- rules ----------
test("settings, PIN codes and the conversation sent to Claude", () => {
    const fixed = tutor.normalize({ freeCredits: 500, dailyLimit: 0, bundles: [{ credits: 10, price: 50 }] });
    assert.equal(fixed.freeCredits, 5);
    assert.equal(fixed.dailyLimit, 30);
    assert.equal(fixed.bundles.length, 3);
    assert.match(tutor.validate({ freeCredits: 5, dailyLimit: 30, bundles: [{ credits: 10, price: 50 }] }).error, /Bundle 1: price/);
    assert.ok(tutor.validate(tutor.defaults()).settings);

    const pin = tutor.newPinCode();
    assert.match(pin, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    assert.equal(tutor.normalizePin(pin.toLowerCase().replace(/-/g, " ")), pin);
    assert.equal(tutor.normalizePin("ABCD-EFGH-IJK0"), "");

    const built = tutor.buildMessages([{ role: "assistant", content: "hi" }, { role: "user", content: "a" }, { role: "user", content: "b" }, { role: "system", content: "x" }], "  What is osmosis? ");
    assert.equal(built.messages[0].role, "user");
    assert.ok(built.messages.every((m, i) => i === 0 || m.role !== built.messages[i - 1].role));
    assert.match(built.messages[built.messages.length - 1].content, /What is osmosis\?$/);
    assert.equal(tutor.buildMessages([], "   ").error, "Type your question first.");

    assert.equal(tutor.startOfNigeriaDay(new Date("2026-12-21T23:30:00Z")).toISOString(), "2026-12-21T23:00:00.000Z");
    assert.equal(tutor.startOfNigeriaDay(new Date("2026-12-21T22:30:00Z")).toISOString(), "2026-12-20T23:00:00.000Z");
});

// ---------- small in-memory database ----------
function model(defaults = {}) {
    const rows = [];
    let next = 1;
    const get = (doc, path) => doc[path];
    const matches = (doc, filter) => Object.entries(filter || {}).every(([k, v]) => {
        const value = get(doc, k);
        if (v && typeof v === "object" && !(v instanceof Date)) {
            if ("$gte" in v) return value >= v.$gte;
            if ("$in" in v) return v.$in.includes(value);
            if ("$ne" in v) return value !== v.$ne;
        }
        if (v === null) return value === null || value === undefined;
        return String(value) === String(v);
    });
    const q = value => ({ lean: async () => value, sort() { return this; }, limit() { return this; }, then: (a, b) => Promise.resolve(value).then(a, b) });
    const clone = d => (d ? JSON.parse(JSON.stringify(d)) : null);
    const apply = (doc, update) => {
        for (const [k, v] of Object.entries(update.$set || {})) doc[k] = v;
        for (const [k, v] of Object.entries(update.$inc || {})) doc[k] = (doc[k] || 0) + v;
    };
    const unique = [];
    return {
        rows,
        unique(field) { unique.push(field); return this; },
        async create(data) {
            for (const f of unique) if (rows.some(r => String(r[f]) === String(data[f]))) { const e = new Error("dup"); e.code = 11000; throw e; }
            const doc = { _id: String(next++), createdAt: new Date(), ...defaults, ...data };
            rows.push(doc);
            return { ...clone(doc), toObject: () => clone(doc) };
        },
        async insertMany(docs) { for (const d of docs) await this.create(d); },
        findOne: filter => q(clone(rows.find(r => matches(r, filter)))),
        find: filter => q(rows.filter(r => matches(r, filter)).map(clone)),
        findOneAndUpdate(filter, update, opts = {}) {
            let doc = rows.find(r => matches(r, filter));
            if (!doc && opts.upsert) { doc = { _id: String(next++), ...filter }; rows.push(doc); }
            if (doc) apply(doc, update);
            return q(clone(doc));
        },
        async updateOne(filter, update) { const doc = rows.find(r => matches(r, filter)); if (doc) apply(doc, update); },
        async countDocuments(filter) { return rows.filter(r => matches(r, filter)).length; },
        async exists(filter) { return rows.some(r => matches(r, filter)); },
        async aggregate() { return []; }
    };
}

function fakeApp() {
    const routes = {};
    const add = method => (path, ...handlers) => { routes[`${method} ${path}`] = handlers; };
    const app = { get: add("GET"), post: add("POST"), put: add("PUT") };
    async function call(method, path, { body = {}, query = {}, headers = {}, admin = true } = {}) {
        let out = null;
        const res = {
            statusCode: 200,
            status(c) { this.statusCode = c; return this; },
            set() { return this; },
            json(d) { out = { status: this.statusCode, data: d }; return this; },
            sendStatus(c) { out = { status: c }; return this; }
        };
        const req = { body, query, admin, get: name => headers[name.toLowerCase()] || (name === "host" ? "example.test" : undefined) };
        const handlers = routes[`${method} ${path}`];
        for (const handler of handlers) {
            let moved = false;
            await handler(req, res, () => { moved = true; });
            if (!moved) break;
        }
        return out;
    }
    return { app, call };
}

function setup({ env = { ANTHROPIC_API_KEY: "test-ai", PAYSTACK_SECRET_KEY: "sk_test_x", SITE_URL: "https://cbt.example" } } = {}) {
    const db = {
        Student: model(), GameSetting: model(), TutorWallet: model().unique("student"), TutorLedger: model(),
        TutorPin: model().unique("code"), TutorPayment: model({ status: "pending" }).unique("reference")
    };
    db.Student.rows.push({ _id: "s1", registrationNumber: "GL/001", fullName: "Ada Obi" }, { _id: "s2", registrationNumber: "GL/002", fullName: "Bayo Ade" });
    let signedIn = "s1";
    const studentAuth = { currentStudent: async () => (signedIn ? { id: signedIn, fullName: signedIn === "s1" ? "Ada Obi" : "Bayo Ade" } : null) };
    const adminAuth = { requireAdmin: (req, res, next) => (req.admin ? next() : res.status(401).json({ success: false })) };
    const calls = { claude: [], paystack: [] };
    let claudeReply = "Osmosis is the movement of water...";
    let paystackVerify = { status: "success", amount: 30000, currency: "NGN" };
    const fetchImpl = async (url, options) => {
        if (url.includes("mistral")) {
            calls.claude.push({ url, auth: options.headers.authorization, ...JSON.parse(options.body) });
            return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: claudeReply } }] }) };
        }
        if (url.includes("anthropic")) {
            calls.claude.push(JSON.parse(options.body));
            if (claudeReply instanceof Error) return { ok: false, status: 529, json: async () => ({ error: { message: "overloaded" } }) };
            return { ok: true, status: 200, json: async () => ({ content: [{ type: "text", text: claudeReply }] }) };
        }
        calls.paystack.push({ url, body: options.body ? JSON.parse(options.body) : null, auth: options.headers.Authorization });
        if (url.endsWith("/transaction/initialize")) return { ok: true, status: 200, json: async () => ({ status: true, data: { authorization_url: "https://checkout.paystack.com/abc" } }) };
        return { ok: true, status: 200, json: async () => ({ status: true, data: paystackVerify }) };
    };
    const { app, call } = fakeApp();
    const express = { raw: () => (req, res, next) => next() };
    const ref = { current: null };
    registerTutorWebhook(app, { express, env, confirmPaymentRef: ref });
    ref.current = registerTutorRoutes(app, { studentAuth, adminAuth, ...db, databaseReady: Promise.resolve(true), env, fetchImpl, cacheMs: 0 }).confirmPayment;
    return {
        db, call, calls,
        as: id => { signedIn = id; },
        setReply: r => { claudeReply = r; },
        setVerify: v => { paystackVerify = v; }
    };
}

// ---------- through the routes ----------
test("students must sign in; new students get the free credits once", async () => {
    const t = setup();
    t.as(null);
    const out = await t.call("GET", "/tutor/status");
    assert.equal(out.status, 401);
    assert.equal(out.data.signIn, true);
    t.as("s1");
    const status = (await t.call("GET", "/tutor/status")).data;
    assert.equal(status.balance, 5);
    assert.equal(status.ready, true);
    assert.equal(status.paystack, true);
    await t.call("GET", "/tutor/status");
    assert.equal(t.db.TutorLedger.rows.filter(r => r.kind === "free").length, 1);
});

test("asking spends one credit; failed answers are refunded; no credits and daily limit are enforced", async () => {
    const t = setup();
    const first = await t.call("POST", "/tutor/ask", { body: { message: "What is osmosis?", history: [] } });
    assert.equal(first.status, 200);
    assert.match(first.data.reply, /Osmosis/);
    assert.equal(first.data.balance, 4);
    assert.equal(t.calls.claude[0].model, "claude-haiku-5-5");
    assert.match(t.calls.claude[0].system, /WAEC, NECO, NABTEB and JAMB/);

    t.setReply(new Error("down"));
    const failed = await t.call("POST", "/tutor/ask", { body: { message: "Again?" } });
    assert.equal(failed.status, 502);
    assert.match(failed.data.message, /credit was not used/);
    assert.equal(t.db.TutorWallet.rows[0].balance, 4);

    t.setReply("ok");
    t.db.TutorWallet.rows[0].balance = 0;
    const none = await t.call("POST", "/tutor/ask", { body: { message: "Hi" } });
    assert.equal(none.status, 402);
    assert.equal(none.data.noCredits, true);

    t.db.TutorWallet.rows[0].balance = 100;
    await t.call("PUT", "/admin/tutor", { body: { ...tutor.defaults(), dailyLimit: 2 } });
    assert.equal((await t.call("POST", "/tutor/ask", { body: { message: "Q2" } })).status, 200);
    const limited = await t.call("POST", "/tutor/ask", { body: { message: "Q3" } });
    assert.equal(limited.status, 429);
    assert.match(limited.data.message, /today's limit of 2/);
});

test("switched off or no API key: no answers and no credits used", async () => {
    const t = setup({ env: {} });
    const status = (await t.call("GET", "/tutor/status")).data;
    assert.equal(status.ready, false);
    assert.equal(status.paystack, false);
    const notReady = await t.call("POST", "/tutor/ask", { body: { message: "Hi" } });
    assert.equal(notReady.status, 503);
    assert.equal(t.db.TutorWallet.rows[0].balance, 5);
    const t2 = setup();
    await t2.call("PUT", "/admin/tutor", { body: { ...tutor.defaults(), enabled: false } });
    assert.equal((await t2.call("POST", "/tutor/ask", { body: { message: "Hi" } })).status, 403);
});

test("admin makes PINs; a PIN works once; wrong PINs are limited", async () => {
    const t = setup();
    assert.equal((await t.call("POST", "/admin/tutor/pins", { admin: false, body: { count: 2, credits: 50 } })).status, 401);
    const made = await t.call("POST", "/admin/tutor/pins", { body: { count: 3, credits: 50, label: "₦300 PIN" } });
    assert.equal(made.data.codes.length, 3);
    const [code] = made.data.codes;
    const used = await t.call("POST", "/tutor/redeem", { body: { pin: code.toLowerCase() } });
    assert.equal(used.data.added, 50);
    assert.equal(used.data.balance, 55);
    t.as("s2");
    const again = await t.call("POST", "/tutor/redeem", { body: { pin: code } });
    assert.equal(again.status, 400);
    assert.match(again.data.message, /already been used/);
    for (let i = 0; i < 9; i++) await t.call("POST", "/tutor/redeem", { body: { pin: "AAAA-BBBB-CCCC" } });
    const blocked = await t.call("POST", "/tutor/redeem", { body: { pin: made.data.codes[1] } });
    assert.equal(blocked.status, 429);
    const list = (await t.call("GET", "/admin/tutor/pins", { query: { batch: made.data.batch } })).data.pins;
    assert.equal(list.filter(p => p.used).length, 1);
    assert.equal(list.find(p => p.used).usedByName, "Ada Obi");
});

test("Paystack: start, confirm once (page and webhook), check amount, and the webhook signature", async () => {
    const t = setup();
    const bad = await t.call("POST", "/tutor/pay/start", { body: { bundle: 0, email: "nope" } });
    assert.equal(bad.status, 400);
    const start = await t.call("POST", "/tutor/pay/start", { body: { bundle: 0, email: "ada@example.com" } });
    assert.equal(start.data.url, "https://checkout.paystack.com/abc");
    const init = t.calls.paystack[0];
    assert.equal(init.auth, "Bearer sk_test_x");
    assert.equal(init.body.amount, 30000);
    assert.equal(init.body.callback_url, "https://cbt.example/tutor.html");
    const reference = start.data.reference;

    // Another student can't check someone else's payment.
    t.as("s2");
    assert.equal((await t.call("GET", "/tutor/pay/verify", { query: { reference } })).status, 404);
    t.as("s1");
    const verified = await t.call("GET", "/tutor/pay/verify", { query: { reference } });
    assert.equal(verified.data.status, "paid");
    assert.equal(verified.data.balance, 55);

    // The webhook for the same payment adds nothing more.
    const body = Buffer.from(JSON.stringify({ event: "charge.success", data: { reference } }));
    const sig = crypto.createHmac("sha512", "sk_test_x").update(body).digest("hex");
    assert.equal((await t.call("POST", "/tutor/paystack/webhook", { body, headers: { "x-paystack-signature": "wrong" } })).status, 401);
    assert.equal((await t.call("POST", "/tutor/paystack/webhook", { body, headers: { "x-paystack-signature": sig } })).status, 200);
    await new Promise(r => setTimeout(r, 10));
    assert.equal(t.db.TutorWallet.rows[0].balance, 55);
    assert.equal(t.db.TutorLedger.rows.filter(r => r.kind === "paystack").length, 1);

    // A payment for the wrong amount doesn't add credits.
    const second = await t.call("POST", "/tutor/pay/start", { body: { bundle: 1, email: "ada@example.com" } });
    t.setVerify({ status: "success", amount: 100, currency: "NGN" });
    const wrong = await t.call("GET", "/tutor/pay/verify", { query: { reference: second.data.reference } });
    assert.equal(wrong.data.status, "pending");
    assert.equal(wrong.data.balance, 55);

    // Webhook for a payment the student never came back from.
    const third = await t.call("POST", "/tutor/pay/start", { body: { bundle: 2, email: "ada@example.com" } });
    t.setVerify({ status: "success", amount: 100000, currency: "NGN" });
    const body3 = Buffer.from(JSON.stringify({ event: "charge.success", data: { reference: third.data.reference } }));
    await t.call("POST", "/tutor/paystack/webhook", { body: body3, headers: { "x-paystack-signature": crypto.createHmac("sha512", "sk_test_x").update(body3).digest("hex") } });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(t.db.TutorWallet.rows[0].balance, 305);
});

test("a payment the student never came back from is confirmed when they next open the tutor", async () => {
    const t = setup();
    const start = await t.call("POST", "/tutor/pay/start", { body: { bundle: 1, email: "ada@example.com" } });
    t.setVerify({ status: "success", amount: 50000, currency: "NGN" });
    const status = (await t.call("GET", "/tutor/status")).data;
    assert.equal(status.balance, 105);
    assert.equal(t.db.TutorPayment.rows.find(p => p.reference === start.data.reference).status, "paid");
});

test("admin: settings checks and giving credits by registration number", async () => {
    const t = setup();
    const bad = await t.call("PUT", "/admin/tutor", { body: { ...tutor.defaults(), bundles: [] } });
    assert.equal(bad.status, 400);
    const given = await t.call("POST", "/admin/tutor/give", { body: { registrationNumber: "gl/002", credits: 20 } });
    assert.equal(given.data.studentName, "Bayo Ade");
    assert.equal(given.data.balance, 25);
    assert.equal((await t.call("POST", "/admin/tutor/give", { body: { registrationNumber: "GL/999", credits: 20 } })).status, 404);
    const overview = (await t.call("GET", "/admin/tutor")).data;
    assert.equal(overview.ready.ai, true);
    assert.equal(overview.stats.students, 1);
});

test("AI tutor works with Anthropic, OpenAI or Mistral, whichever key is set", async () => {
    await require("./fixtures/ai-cases")(tutor);
});

test("with only a Mistral key, answers come from Mistral and the admin page says so", async () => {
    const t = setup({ env: { MISTRAL_API_KEY: "m-key", PAYSTACK_SECRET_KEY: "sk_test_x", SITE_URL: "https://cbt.example" } });
    t.as("s1");
    assert.equal((await t.call("GET", "/tutor/status")).data.ready, true);
    const ans = await t.call("POST", "/tutor/ask", { body: { message: "What is photosynthesis?" } });
    assert.equal(ans.status, 200);
    assert.equal(ans.data.balance, 4);
    assert.equal(t.calls.claude[0].auth, "Bearer m-key");
    assert.equal(t.calls.claude[0].model, "mistral-small-latest");
    const overview = (await t.call("GET", "/admin/tutor")).data;
    assert.equal(overview.ready.ai, true);
    assert.equal(overview.ready.aiName, "Mistral");
});

test("no AI key at all: not set up", async () => {
    const t = setup({ env: { PAYSTACK_SECRET_KEY: "sk_test_x" } });
    t.as("s1");
    assert.equal((await t.call("GET", "/tutor/status")).data.ready, false);
    assert.equal((await t.call("POST", "/tutor/ask", { body: { message: "Hi" } })).status, 503);
    assert.equal((await t.call("GET", "/admin/tutor")).data.ready.aiName, "");
});

test("admin can choose which AI service answers", async () => {
    require("./fixtures/ai-cases").choiceCases(tutor);
    const t = setup({ env: { ANTHROPIC_API_KEY: "a-key", MISTRAL_API_KEY: "m-key", PAYSTACK_SECRET_KEY: "sk_test_x" } });
    let overview = (await t.call("GET", "/admin/tutor")).data;
    assert.equal(overview.settings.provider, "auto");
    assert.equal(overview.ready.aiName, "Anthropic (Claude)");
    assert.deepEqual(overview.ready.providers.map(p => p.ready), [true, false, true]);
    const saved = await t.call("PUT", "/admin/tutor", { body: { ...overview.settings, provider: "mistral" } });
    assert.equal(saved.status, 200);
    assert.equal(saved.data.settings.provider, "mistral");
    overview = (await t.call("GET", "/admin/tutor")).data;
    assert.equal(overview.ready.aiName, "Mistral");
    t.as("s1");
    await t.call("GET", "/tutor/status");
    const ans = await t.call("POST", "/tutor/ask", { body: { message: "What is a noun?" } });
    assert.equal(ans.status, 200);
    assert.equal(t.calls.claude.at(-1).auth, "Bearer m-key");
    const bad = await t.call("PUT", "/admin/tutor", { body: { ...overview.settings, provider: "gemini" } });
    assert.equal(bad.status, 400);
});
