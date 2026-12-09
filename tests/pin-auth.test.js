const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { once } = require("node:events");
const { createUsePinHandler, PIN_ATTEMPT_LIMIT, PIN_FAILURE_LIMIT } = require("../pin-auth");

async function startTestServer(Pin, options) {
    const app = express();
    app.use(express.json());
    app.post("/use-pin", createUsePinHandler(Pin, options));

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
        })
    };
}

function postPin(baseUrl, pin) {
    return fetch(`${baseUrl}/use-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin })
    });
}

test("two simultaneous requests consume an unused PIN only once", async t => {
    const record = { pin: "123456", used: false };
    const Pin = {
        async findOneAndUpdate(filter, update) {
            if (record.pin !== filter.pin || record.used !== filter.used) return null;
            record.used = update.$set.used;
            return { ...record };
        }
    };
    const context = await startTestServer(Pin);
    t.after(context.close);

    const responses = await Promise.all([
        postPin(context.baseUrl, "123456"),
        postPin(context.baseUrl, "123456")
    ]);
    const bodies = await Promise.all(responses.map(response => response.json()));

    assert.equal(responses.filter(response => response.status === 200).length, 1);
    assert.equal(bodies.filter(body => body.success === true).length, 1);
    assert.equal(responses.filter(response => response.status === 401).length, 1);
    assert.equal(record.used, true);
});

test("invalid PIN input is rejected without querying PIN records", async t => {
    let queryCount = 0;
    const Pin = {
        async findOneAndUpdate() {
            queryCount += 1;
            return null;
        }
    };
    const context = await startTestServer(Pin);
    t.after(context.close);

    const response = await postPin(context.baseUrl, { value: "123456" });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
    assert.match(body.message, /valid exam PIN/i);
    assert.equal(queryCount, 0);
});

test("repeated PIN failures are limited per IP", async t => {
    const Pin = { async findOneAndUpdate() { return null; } };
    const context = await startTestServer(Pin);
    t.after(context.close);

    for (let attempt = 0; attempt < PIN_FAILURE_LIMIT; attempt += 1) {
        const response = await postPin(context.baseUrl, "000000");
        assert.equal(response.status, 401);
    }

    const limitedResponse = await postPin(context.baseUrl, "000000");
    const body = await limitedResponse.json();
    assert.equal(limitedResponse.status, 429);
    assert.equal(body.success, false);
    assert.match(body.message, /wait a few minutes/i);
});

test("the total PIN attempt burst is limited per IP", async t => {
    const Pin = { async findOneAndUpdate() { return { pin: "123456", used: true }; } };
    const context = await startTestServer(Pin);
    t.after(context.close);

    for (let attempt = 0; attempt < PIN_ATTEMPT_LIMIT; attempt += 1) {
        const response = await postPin(context.baseUrl, "123456");
        assert.equal(response.status, 200);
    }

    const limitedResponse = await postPin(context.baseUrl, "123456");
    assert.equal(limitedResponse.status, 429);
});

test("an accepted PIN stores a hashed exam pass and sets the pass cookie", async t => {
    const record = { pin: "654321", used: false };
    let savedUpdate = null;
    const Pin = {
        async findOneAndUpdate(filter, update) {
            if (record.pin !== filter.pin || record.used !== filter.used) return null;
            savedUpdate = update.$set;
            Object.assign(record, update.$set);
            return { ...record };
        }
    };
    const context = await startTestServer(Pin);
    t.after(context.close);

    const response = await postPin(context.baseUrl, "654321");
    assert.equal(response.status, 200);
    const cookie = response.headers.get("set-cookie");
    const match = /exam_pass=([A-Za-z0-9_-]{43});/.exec(cookie || "");
    assert.ok(match, "exam_pass cookie is set");
    assert.match(cookie, /HttpOnly/);
    assert.equal(savedUpdate.used, true);
    assert.equal(savedUpdate.passHash, require("../exam-pass").hashPassToken(match[1]));
    assert.ok(savedUpdate.passExpiresAt instanceof Date);
});
