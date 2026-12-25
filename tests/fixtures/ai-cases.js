// Shared checks for the AI provider code (used by both sites' tests).
const assert = require("node:assert/strict");
module.exports = async function aiCases(tutor) {
  // which service is used
  assert.equal(tutor.pickProvider({}), null);
  assert.equal(tutor.pickProvider({ MISTRAL_API_KEY: "  " }), null);
  assert.deepEqual(tutor.pickProvider({ MISTRAL_API_KEY: "m1" }), { provider: "mistral", name: "Mistral", apiKey: "m1", model: "mistral-small-latest" });
  assert.equal(tutor.pickProvider({ MISTRAL_API_KEY: "m1", OPENAI_API_KEY: "o1" }).provider, "openai");
  assert.equal(tutor.pickProvider({ MISTRAL_API_KEY: "m1", OPENAI_API_KEY: "o1", ANTHROPIC_API_KEY: "a1" }).provider, "anthropic");
  assert.equal(tutor.pickProvider({ MISTRAL_API_KEY: "m1", ANTHROPIC_API_KEY: "a1", TUTOR_PROVIDER: "Mistral" }).provider, "mistral");
  assert.equal(tutor.pickProvider({ ANTHROPIC_API_KEY: "a1", TUTOR_PROVIDER: "mistral" }).provider, "anthropic"); // asked-for key missing
  assert.equal(tutor.pickProvider({ ANTHROPIC_API_KEY: "a1", TUTOR_PROVIDER: "nonsense" }).provider, "anthropic");
  assert.equal(tutor.pickProvider({ MISTRAL_API_KEY: "m1", TUTOR_MODEL: "mistral-medium-latest" }).model, "mistral-medium-latest");

  // what is sent and how the answer is read
  const sent = [];
  let respond;
  const fetchImpl = async (url, init) => { sent.push({ url, headers: init.headers, body: JSON.parse(init.body) }); return respond(url); };
  const messages = [{ role: "user", content: "What is osmosis?" }];

  respond = () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { role: "assistant", content: " Osmosis is... " } }] }) });
  assert.equal(await tutor.askTutor({ provider: "mistral", apiKey: "m1", model: "mistral-small-latest", messages, fetchImpl }), "Osmosis is...");
  let s = sent.pop();
  assert.equal(s.url, "https://api.mistral.ai/v1/chat/completions");
  assert.equal(s.headers.authorization, "Bearer m1");
  assert.equal(s.body.model, "mistral-small-latest");
  assert.equal(s.body.max_tokens, 900);
  assert.equal(s.body.messages[0].role, "system"); assert.match(s.body.messages[0].content, /GraceLight Tutor/);
  assert.deepEqual(s.body.messages.slice(1), messages);

  // answers given as pieces (some models do this): only the text pieces are kept
  respond = () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: [{ type: "thinking", thinking: [] }, { type: "text", text: "Part 1. " }, { type: "text", text: "Part 2." }] } }] }) });
  assert.equal(await tutor.askTutor({ provider: "mistral", apiKey: "m1", messages, fetchImpl }), "Part 1. Part 2.");
  assert.equal(sent.pop().body.model, "mistral-small-latest");

  respond = () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "Hi" } }] }) });
  assert.equal(await tutor.askTutor({ provider: "openai", apiKey: "o1", messages, fetchImpl }), "Hi");
  s = sent.pop();
  assert.equal(s.url, "https://api.openai.com/v1/chat/completions");
  assert.equal(s.headers.authorization, "Bearer o1");
  assert.equal(s.body.model, "gpt-4o-mini"); assert.equal(s.body.max_completion_tokens, 900); assert.equal(s.body.max_tokens, undefined);

  respond = () => ({ ok: true, status: 200, json: async () => ({ content: [{ type: "text", text: "Claude says hi" }] }) });
  assert.equal(await tutor.askTutor({ provider: "anthropic", apiKey: "a1", messages, fetchImpl }), "Claude says hi");
  s = sent.pop();
  assert.equal(s.url, "https://api.anthropic.com/v1/messages"); assert.equal(s.headers["x-api-key"], "a1"); assert.match(s.body.system, /GraceLight Tutor/);
  assert.equal(await tutor.askClaude({ apiKey: "a1", messages, fetchImpl }), "Claude says hi");

  // errors are reported clearly (Mistral's free tier can say "rate limit")
  respond = () => ({ ok: false, status: 429, json: async () => ({ message: "Requests rate limit exceeded" }) });
  await assert.rejects(tutor.askTutor({ provider: "mistral", apiKey: "m1", messages, fetchImpl }), /Mistral\): Requests rate limit exceeded/);
  respond = () => ({ ok: false, status: 401, json: async () => ({ error: { message: "Incorrect API key provided" } }) });
  await assert.rejects(tutor.askTutor({ provider: "openai", apiKey: "bad", messages, fetchImpl }), /OpenAI\): Incorrect API key/);
  respond = () => ({ ok: true, status: 200, json: async () => ({ choices: [] }) });
  await assert.rejects(tutor.askTutor({ provider: "mistral", apiKey: "m1", messages, fetchImpl }), /no answer/);
};

module.exports.choiceCases = function choiceCases(tutor) {
  const keys = { ANTHROPIC_API_KEY: "a1", OPENAI_API_KEY: "o1", MISTRAL_API_KEY: "m1" };
  assert.equal(tutor.pickProvider(keys).provider, "anthropic");
  assert.equal(tutor.pickProvider(keys, "auto").provider, "anthropic");
  assert.equal(tutor.pickProvider(keys, "mistral").provider, "mistral");
  assert.equal(tutor.pickProvider(keys, "openai").provider, "openai");
  assert.equal(tutor.pickProvider({ MISTRAL_API_KEY: "m1" }, "anthropic").provider, "mistral"); // chosen one has no key
  assert.equal(tutor.pickProvider({ ...keys, TUTOR_PROVIDER: "openai" }, "mistral").provider, "mistral"); // admin choice wins
  assert.equal(tutor.pickProvider(keys, "nonsense").provider, "anthropic");
  assert.deepEqual(tutor.providerList({ MISTRAL_API_KEY: "m1", OPENAI_API_KEY: " " }).map(p => [p.id, p.ready]), [["anthropic", false], ["openai", false], ["mistral", true]]);
  assert.equal(JSON.stringify(tutor.providerList(keys)).includes("m1"), false); // never shows a key
  // saved setting
  assert.equal(tutor.defaults().provider, "auto");
  assert.equal(tutor.normalize({ provider: "mistral" }).provider, "mistral");
  assert.equal(tutor.normalize({ provider: "evil" }).provider, "auto");
  assert.equal(tutor.normalize({}).provider, "auto");
  const ok = { freeCredits: 5, dailyLimit: 30, bundles: [{ credits: 50, price: 300 }] };
  assert.equal(tutor.validate({ ...ok, provider: "openai" }).settings.provider, "openai");
  assert.equal(tutor.validate({ ...ok }).settings.provider, "auto");
  assert.match(tutor.validate({ ...ok, provider: "gemini" }).error, /AI service/);
};
