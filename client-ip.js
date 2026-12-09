// The visitor's real network address.
//
// Render sits behind Cloudflare. Cloudflare sets CF-Connecting-IP (and True-Client-IP) to the visitor's
// own address and overwrites anything the visitor sends, so these can be trusted. Without them, Express's
// req.ip (with "trust proxy" 1) is the address that connected to Render, which can be a Cloudflare server
// shared by many students.

const IP_PATTERN = /^[0-9a-fA-F:.]{2,45}$/;

function headerIp(req, name) {
    const value = req.headers && req.headers[name];
    const text = typeof value === "string" ? value.trim() : "";
    return IP_PATTERN.test(text) ? text : null;
}

function clientIp(req) {
    return headerIp(req, "cf-connecting-ip")
        || headerIp(req, "true-client-ip")
        || req.ip
        || (req.socket && req.socket.remoteAddress)
        || "unknown";
}

module.exports = { clientIp };
