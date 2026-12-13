// B2: invalid_model is decided by the provider's structured error, not by the word "model" in free text.
const test = require('node:test'), assert = require('node:assert/strict');
const { makeHandler } = require('../api/propose');
async function call(status, body) {
  const h = makeHandler({ fetchImpl: async () => ({ ok: false, status, json: async () => body, text: async () => '' }), env: { ANTHROPIC_API_KEY: 'k' }, limiter: { hit: async () => ({ ok: true }) } });
  const res = { setHeader() {}, end(s) { this.body = JSON.parse(s); } }, o = console.error; console.error = () => {};
  try { await h({ method: 'POST', headers: {}, body: { text: 'We need a website.' } }, res); } finally { console.error = o; }
  return res.body.error;
}
test('400 that merely mentions "model" is provider_error', async () => {
  assert.equal(await call(400, { error: { type: 'invalid_request_error', message: 'max_tokens is too large for this request. See the model documentation.' } }), 'provider_error');
});
test('404 is invalid_model', async () => assert.equal(await call(404, {}), 'invalid_model'));
test('not_found_error type is invalid_model', async () => assert.equal(await call(400, { error: { type: 'not_found_error', message: 'x' } }), 'invalid_model'));
test('a model-specific message is invalid_model', async () => assert.equal(await call(400, { error: { type: 'invalid_request_error', message: 'model: claude-x does not exist' } }), 'invalid_model'));
