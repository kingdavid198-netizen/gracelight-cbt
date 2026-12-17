// Sends email through the Google Apps Script web app that runs under the centre's Gmail
// (the same one the learning centre site uses). It is reached over HTTPS, which Render's
// free plan allows, unlike normal SMTP email.

async function sendViaGmailScript({ to, subject, text, html }, env = process.env) {
    if (!env.GMAIL_SCRIPT_URL || !env.GMAIL_SCRIPT_SECRET) {
        throw new Error("Email is not configured (GMAIL_SCRIPT_URL / GMAIL_SCRIPT_SECRET)");
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
        const response = await fetch(env.GMAIL_SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ secret: env.GMAIL_SCRIPT_SECRET, to, subject, text, html }),
            redirect: "follow",
            signal: controller.signal
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload || !payload.ok) {
            throw new Error(`Gmail script refused the email: ${(payload && payload.error) || `HTTP ${response.status}`}`);
        }
    } finally {
        clearTimeout(timer);
    }
}

function sendAdminResetEmail({ to, link }) {
    const text = [
        "Someone asked to reset the GraceLight CBT admin password.",
        "",
        "To choose a new password, open this link within 30 minutes:",
        link,
        "",
        "The link works once. If you did not ask for this, ignore this email and your password stays the same."
    ].join("\n");
    const safeLink = link.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:20px;color:#111">
        <h2 style="color:#054b88;margin-top:0">Reset your GraceLight CBT admin password</h2>
        <p>Someone asked to reset the admin password for GraceLight CBT.</p>
        <p><a href="${safeLink}" style="display:inline-block;background:#054b88;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Choose a new password</a></p>
        <p style="color:#555;font-size:14px">The link works once and expires in 30 minutes. If you did not ask for this, ignore this email and your password stays the same.</p>
      </div>`;
    return sendViaGmailScript({ to, subject: "Reset your GraceLight CBT admin password", text, html });
}

module.exports = { sendViaGmailScript, sendAdminResetEmail };
