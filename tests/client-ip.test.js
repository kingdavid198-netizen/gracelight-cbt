const test = require("node:test");
const assert = require("node:assert/strict");
const { clientIp } = require("../client-ip");

test("the Cloudflare visitor address is used when present", () => {
    assert.equal(clientIp({ headers: { "cf-connecting-ip": "102.89.1.2" }, ip: "172.70.0.1" }), "102.89.1.2");
    assert.equal(clientIp({ headers: { "true-client-ip": "2001:db8::1" }, ip: "172.70.0.1" }), "2001:db8::1");
});

test("odd header values are ignored and Express's address is used", () => {
    assert.equal(clientIp({ headers: { "cf-connecting-ip": "<script>" }, ip: "10.0.0.5" }), "10.0.0.5");
    assert.equal(clientIp({ headers: {}, socket: { remoteAddress: "127.0.0.1" } }), "127.0.0.1");
    assert.equal(clientIp({ headers: {} }), "unknown");
});
