// GraceLight AI Tutor: settings, PIN codes, the tutor's instructions, and calls to Claude and Paystack.
// Students spend 1 credit per answer. Credits come from free credits, PINs, or Paystack payments.
// Answers need one AI key in the Render environment: ANTHROPIC_API_KEY, OPENAI_API_KEY or MISTRAL_API_KEY
// The admin can pick which one to use (Settings → AI service); "Automatic" uses the first key found in that order.
// TUTOR_MODEL can set a model.
// Online payments need PAYSTACK_SECRET_KEY.

const crypto = require("crypto");

const SETTINGS_KEY = "tutor";
const DEFAULT_MODEL = "claude-haiku-5-5";

// The AI services the tutor can use, in order of preference when more than one key is set.
const PROVIDERS = {
    anthropic: { name: "Anthropic (Claude)", keyName: "ANTHROPIC_API_KEY", model: "claude-haiku-5-5" },
    openai: { name: "OpenAI", keyName: "OPENAI_API_KEY", model: "gpt-4o-mini" },
    mistral: { name: "Mistral", keyName: "MISTRAL_API_KEY", model: "mistral-small-latest" }
};
const MAX_MESSAGE_CHARS = 1500;
const MAX_HISTORY_MESSAGES = 8;
const MAX_HISTORY_CHARS = 2500;
const MAX_ANSWER_TOKENS = 900;
const PIN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I, easy to read on paper

const SYSTEM_PROMPT = [
    "You are GraceLight Tutor, a friendly and patient tutor for secondary school students in Nigeria",
    "preparing for WAEC, NECO, NABTEB and JAMB (UTME) exams at GraceLight Learning Centre.",
    "Explain in clear, simple English, step by step, in short paragraphs. Use everyday Nigerian examples where they help.",
    "For a multiple-choice question: say which option is correct, explain why, and briefly say why the other options are wrong.",
    "For calculations, show each step of the working using plain symbols (for example x^2, sqrt(16), 3/4).",
    "Keep answers under about 250 words unless the student asks for more detail. Use plain text; simple numbered or bulleted lists are fine.",
    "Stay on school subjects, study skills and exam preparation. If asked about something else, kindly say you can only help with schoolwork.",
    "Help students learn: for assignments, guide them and explain, rather than writing a complete answer for them to copy.",
    "If you are not sure about something, say so honestly instead of guessing."
].join(" ");

function defaults() {
    return {
        enabled: true,
        provider: "auto",
        freeCredits: 5,
        dailyLimit: 30,
        bundles: [
            { credits: 50, price: 300 },
            { credits: 100, price: 500 },
            { credits: 250, price: 1000 }
        ]
    };
}

const LIMITS = {
    freeCredits: [0, 100],
    dailyLimit: [1, 500],
    bundleCredits: [1, 10000],
    bundlePrice: [100, 100000],
    bundles: [1, 4]
};

function wholeIn(value, [min, max]) {
    const n = Number(value);
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

function record(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

// Saved settings with anything missing or out of range replaced by the default.
function normalize(raw) {
    const base = defaults();
    const saved = record(raw);
    const bundles = Array.isArray(saved.bundles)
        ? saved.bundles.map(b => ({ credits: wholeIn(record(b).credits, LIMITS.bundleCredits), price: wholeIn(record(b).price, LIMITS.bundlePrice) }))
            .filter(b => b.credits && b.price).slice(0, LIMITS.bundles[1])
        : [];
    return {
        enabled: saved.enabled !== false,
        provider: Object.prototype.hasOwnProperty.call(PROVIDERS, saved.provider) ? saved.provider : "auto",
        freeCredits: wholeIn(saved.freeCredits, LIMITS.freeCredits) ?? base.freeCredits,
        dailyLimit: wholeIn(saved.dailyLimit, LIMITS.dailyLimit) ?? base.dailyLimit,
        bundles: bundles.length ? bundles : base.bundles
    };
}

// What the admin typed: { settings } or { error }.
function validate(input) {
    const body = record(input);
    if (body.provider !== undefined && body.provider !== "auto" && !Object.prototype.hasOwnProperty.call(PROVIDERS, body.provider)) {
        return { error: "Choose an AI service from the list." };
    }
    if (wholeIn(body.freeCredits, LIMITS.freeCredits) === null) return { error: "Free credits for new students must be a whole number from 0 to 100." };
    if (wholeIn(body.dailyLimit, LIMITS.dailyLimit) === null) return { error: "Daily limit must be a whole number from 1 to 500 questions." };
    if (!Array.isArray(body.bundles) || body.bundles.length < LIMITS.bundles[0] || body.bundles.length > LIMITS.bundles[1]) {
        return { error: "Add between 1 and 4 credit bundles." };
    }
    for (const [i, bundle] of body.bundles.entries()) {
        if (wholeIn(record(bundle).credits, LIMITS.bundleCredits) === null) return { error: `Bundle ${i + 1}: credits must be a whole number from 1 to 10,000.` };
        if (wholeIn(record(bundle).price, LIMITS.bundlePrice) === null) return { error: `Bundle ${i + 1}: price must be a whole number of naira from ₦100 to ₦100,000.` };
    }
    return { settings: normalize(body) };
}

// ---------- PINs ----------
function newPinCode(randomBytes = crypto.randomBytes) {
    const bytes = randomBytes(12);
    let code = "";
    for (let i = 0; i < 12; i++) code += PIN_ALPHABET[bytes[i] % PIN_ALPHABET.length];
    return `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8)}`;
}

// What a student typed, in the stored form (XXXX-XXXX-XXXX), or "" if it can't be a PIN.
function normalizePin(value) {
    const clean = String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length !== 12 || [...clean].some(ch => !PIN_ALPHABET.includes(ch))) return "";
    return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8)}`;
}

// ---------- the conversation sent to Claude ----------
function cleanText(value, max) {
    return typeof value === "string" ? value.replace(/\u0000/g, "").trim().slice(0, max) : "";
}

// The student's new message plus a short, checked history (alternating, starting with the student).
function buildMessages(history, message) {
    const text = cleanText(message, MAX_MESSAGE_CHARS);
    if (!text) return { error: "Type your question first." };
    const earlier = (Array.isArray(history) ? history : [])
        .map(item => ({ role: record(item).role === "assistant" ? "assistant" : "user", content: cleanText(record(item).content, MAX_HISTORY_CHARS) }))
        .filter(item => item.content)
        .slice(-MAX_HISTORY_MESSAGES);
    const messages = [];
    for (const item of [...earlier, { role: "user", content: text }]) {
        if (messages.length && messages[messages.length - 1].role === item.role) {
            messages[messages.length - 1].content += "\n\n" + item.content;
        } else {
            messages.push({ ...item });
        }
    }
    while (messages.length && messages[0].role !== "user") messages.shift();
    return { messages };
}

// Which AI service to use, or null when no key is set. The admin's choice comes first when its key is set;
// otherwise TUTOR_PROVIDER, then the first key found (Anthropic, OpenAI, Mistral).
function pickProvider(env = {}, preferred = "auto") {
    const order = Object.keys(PROVIDERS);
    const asked = [preferred, String(env.TUTOR_PROVIDER || "").trim().toLowerCase()].filter(id => order.includes(id));
    for (const provider of [...asked, ...order]) {
        const apiKey = String(env[PROVIDERS[provider].keyName] || "").trim();
        if (apiKey) {
            const model = String(env.TUTOR_MODEL || "").trim() || PROVIDERS[provider].model;
            return { provider, name: PROVIDERS[provider].name, apiKey, model };
        }
    }
    return null;
}

// Each AI service and whether its key is in place (for the admin page; never the key itself).
function providerList(env = {}) {
    return Object.entries(PROVIDERS).map(([id, p]) => ({ id, name: p.name, keyName: p.keyName, ready: Boolean(String(env[p.keyName] || "").trim()) }));
}

function textOf(content) {
    if (typeof content === "string") return content;
    return (Array.isArray(content) ? content : [])
        .filter(block => block && block.type === "text")
        .map(block => block.text || "")
        .join("");
}

function requestFor(provider, apiKey, model, messages) {
    if (provider === "anthropic") {
        return {
            url: "https://api.anthropic.com/v1/messages",
            headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
            body: { model, max_tokens: MAX_ANSWER_TOKENS, system: SYSTEM_PROMPT, messages }
        };
    }
    const chat = [{ role: "system", content: SYSTEM_PROMPT }, ...messages];
    if (provider === "openai") {
        return {
            url: "https://api.openai.com/v1/chat/completions",
            headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
            body: { model, max_completion_tokens: MAX_ANSWER_TOKENS, messages: chat }
        };
    }
    return {
        url: "https://api.mistral.ai/v1/chat/completions",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: { model, max_tokens: MAX_ANSWER_TOKENS, messages: chat }
    };
}

async function askTutor({ provider = "anthropic", apiKey, model, messages, fetchImpl = fetch, timeoutMs = 45000 }) {
    const req = requestFor(provider, apiKey, model || PROVIDERS[provider].model, messages);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetchImpl(req.url, { method: "POST", headers: req.headers, body: JSON.stringify(req.body), signal: controller.signal });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data) {
            const reason = (data && data.error && data.error.message) || (data && typeof data.message === "string" && data.message) || `HTTP ${response.status}`;
            throw new Error(`Tutor service error (${PROVIDERS[provider].name}): ${reason}`);
        }
        const choice = Array.isArray(data.choices) ? data.choices[0] : null;
        const text = (provider === "anthropic" ? textOf(data.content) : textOf(choice && choice.message && choice.message.content)).trim();
        if (!text) throw new Error("Tutor service returned no answer");
        return text;
    } finally {
        clearTimeout(timer);
    }
}

// Kept for older callers: Claude only.
function askClaude(options) {
    return askTutor({ ...options, provider: "anthropic" });
}

// ---------- Paystack ----------
function newPaymentReference() {
    return "GLT-" + crypto.randomBytes(10).toString("hex");
}

async function paystackRequest({ secretKey, path, method = "GET", body, fetchImpl = fetch }) {
    const response = await fetchImpl(`https://api.paystack.co${path}`, {
        method,
        headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || data.status !== true) {
        throw new Error(`Paystack error: ${(data && data.message) || `HTTP ${response.status}`}`);
    }
    return data.data;
}

// Paystack signs each webhook with HMAC-SHA512 of the raw body, using the secret key.
function validPaystackSignature(rawBody, signature, secretKey) {
    if (!rawBody || !signature || !secretKey) return false;
    const expected = crypto.createHmac("sha512", secretKey).update(rawBody).digest("hex");
    const given = String(signature);
    return given.length === expected.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

function validEmail(value) {
    const email = String(value || "").trim().toLowerCase();
    return email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

// Midnight in Nigeria (UTC+1), for the daily limit.
function startOfNigeriaDay(now = new Date()) {
    const lagos = new Date(now.getTime() + 60 * 60 * 1000);
    return new Date(Date.UTC(lagos.getUTCFullYear(), lagos.getUTCMonth(), lagos.getUTCDate()) - 60 * 60 * 1000);
}

module.exports = {
    SETTINGS_KEY,
    DEFAULT_MODEL,
    PROVIDERS,
    SYSTEM_PROMPT,
    MAX_MESSAGE_CHARS,
    defaults,
    normalize,
    validate,
    newPinCode,
    normalizePin,
    buildMessages,
    pickProvider,
    providerList,
    askTutor,
    askClaude,
    newPaymentReference,
    paystackRequest,
    validPaystackSignature,
    validEmail,
    startOfNigeriaDay
};
