// Round 3 tests: reply loop, paste cleaning, question sheet, export, request-type picker.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const pub = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const els = {};
const ctx = vm.createContext({ console, document: { getElementById: (id) => (els[id] ||= { innerHTML: '', value: '' }) } });
vm.runInContext(pub('app.js'), ctx);
vm.runInContext(pub('round3.js'), ctx);
const ev = (c) => vm.runInContext(c, ctx), J = (c) => JSON.parse(ev(`JSON.stringify(${c})`));
const load = (t) => { ctx.__t = t; ev('S=fresh(__t); scan(__t).forEach(mk);'); };
const BASE = 'Hi, we need a website for our bakery. Make it modern.';

test('reply resolves a MISSING slot with a verifiable quote, proposed only', () => {
  load(BASE);
  assert.equal(J('snap()').deadline, 'missing');
  const r = J('replyCore("We need it live by 20 March.")');
  assert.ok(r.diff.ch.some((c) => c.nm === 'Deadline and dates' && c.from === 'missing' && c.to === 'stated'));
  const pts = J('S.pts.filter(p=>p.round===1)');
  assert.ok(pts.length >= 1);
  for (const p of pts) { assert.equal(J('S.t').slice(p.a, p.b), p.quote); assert.equal(p.state, 'proposed'); }
});
test('reply keeps negation: exclusions are not STATED requirements', () => {
  load(BASE);
  ev('replyCore("We do not want an online shop.")');
  assert.equal(J('S.pts.filter(p=>p.round===1&&p.kind!=="excl"&&p.label==="STATED")').length, 0);
});
test('reply rejects empty, too long and pre-review input', () => {
  ev('S=null'); assert.ok(J('replyCore("x")').err);
  load(BASE);
  assert.ok(J('replyCore("   ")').err);
  assert.ok(J('replyCore("a ".repeat(2000))').err);
});
test('question sheet is plain language with tick boxes and no priority labels', () => {
  load(BASE);
  const s = ev('sheetText()');
  assert.match(s, /1\. /); assert.match(s, /\u2610/); assert.doesNotMatch(s, /\bP[123]\b/);
  assert.match(s, /Not a contract or legal advice/);
});
test('markdown export carries the disclaimer and open questions', () => {
  load(BASE);
  const m = ev('mdDoc()');
  assert.match(m, /^# Project brief/); assert.match(m, /Not a contract or legal advice/); assert.match(m, /## Open questions/);
});
test('request type changes the first question and can be reset', () => {
  ev('applyType("app")'); assert.match(ev('SL[0][3]'), /screens or features/);
  ev('applyType("")'); assert.match(ev('SL[0][3]'), /What exactly should be delivered/);
});

// cleanPaste regression cases (B1)
const cp = (s) => J(`cleanPaste(${JSON.stringify(s)})`);
test('B1: a "Date:" line inside the request is not a header', () => {
  const r = cp('Date: we need it by 15 March\nWe want a 5-page site');
  assert.equal(r.n, 0); assert.match(r.text, /15 March/);
});
test('B1: a "To:" line with no address is kept', () => {
  const r = cp('To: be honest we want a blog\n\nAnd a contact form.');
  assert.equal(r.n, 0); assert.match(r.text, /we want a blog/);
});
test('B1: a mid-message "--" without contact details loses nothing', () => {
  const r = cp('We need 3 pages.\n\n--\nAlso a contact form and a blog.\nLive by 1 July.');
  assert.equal(r.n, 0); assert.match(r.text, /Live by 1 July/);
});
test('B1: a Gmail-style reply is still cleaned and the categories are named', () => {
  const raw = 'From: Priya <p@x.com>\nSent: 14 Dec 2026 10:42\nTo: me@x.com\nSubject: Website\n\nNeed a site by 20 March.\n\nOn Mon, 14 Dec 2026, Sam wrote:\n> old text\n\n-- \nPriya\n+91 98765 43210';
  const r = cp(raw);
  assert.match(r.text, /Need a site by 20 March\./);
  assert.match(r.text, /Subject: Website/);
  for (const bad of ['From:', 'old text', '98765']) assert.ok(!r.text.includes(bad), bad);
  assert.deepEqual(r.cats, ['headers', 'quoted reply', 'signature']);
  ctx.__c = r; const n = ev('cleanNotice(__c)');
  assert.match(n, /headers/); assert.match(n, /quoted reply/); assert.match(n, /signature/);
});
test('B1: chat timestamps are reported as a category', () => {
  assert.deepEqual(cp('[10:42] Priya: Need a site by 20 March').cats, ['chat timestamps']);
});
test('B1: a "--" followed by prose is not a signature, even with a phone number', () => {
  const r = cp('We need 3 pages.\n\n--\nWe also want a blog, call me on +91 98765 43210');
  assert.equal(r.n, 0); assert.match(r.text, /We also want a blog/);
});
