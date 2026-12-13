// Round 3.1 regression tests: cleanPaste safety, mk() outcome counters, privacy invariants, disclaimer survival.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const pubDir = path.join(__dirname, '..', 'public'), pub = (f) => fs.readFileSync(path.join(pubDir, f), 'utf8');
const els = {};
const ctx = vm.createContext({ console, document: { getElementById: (id) => (els[id] ||= { innerHTML: '', value: '' }) } });
vm.runInContext(pub('app.js'), ctx); vm.runInContext(pub('round3.js'), ctx);
const ev = (c) => vm.runInContext(c, ctx), J = (c) => JSON.parse(ev(`JSON.stringify(${c})`));
const DISC = 'Not a contract or legal advice';

test('B3: mk() counts not_found and deduped separately and loses neither', () => {
  ctx.__t = 'We need a website for our bakery.'; ctx.__sx = { notFound: 0, deduped: 0 };
  ev('S=fresh(__t)');
  const P = (q) => `mk({quote:${JSON.stringify(q)},label:"STATED",slot:"scope",kind:"item",src:"ai"},__sx)`;
  assert.ok(J(P('website for our bakery')));
  assert.equal(J(P('a spaceship')), null);
  assert.equal(J(P('for our bakery')), null);
  assert.deepEqual(J('__sx'), { notFound: 1, deduped: 1 });
  assert.equal(J('S.drop.length'), 1);
});
test('B4: skipped-overlap line is shown with the right count', () => {
  assert.equal(ev('dedupNote(0)'), '');
  assert.match(ev('dedupNote(1)'), /1 suggested point matched an existing item and was not added/);
  assert.match(ev('dedupNote(3)'), /3 suggested points matched existing items and were not added/);
});
test('D3: the disclaimer survives the question sheet and the Markdown export', () => {
  ctx.__t = 'Hi, we need a website for our bakery. Make it modern.'; ev('S=fresh(__t); scan(__t).forEach(mk);');
  assert.ok(ev('sheetText()').includes(DISC)); assert.ok(ev('mdDoc()').includes(DISC));
});
test('E: privacy and CSP invariants hold in public/', () => {
  const files = fs.readdirSync(pubDir).filter((f) => /\.(js|html)$/.test(f));
  for (const f of files) {
    const t = pub(f);
    assert.doesNotMatch(t, /localStorage|sessionStorage|document\.cookie|indexedDB/, f);
    assert.doesNotMatch(t, /\son(?:click|change|input|submit|load|error|focus|blur|key\w+|mouse\w+)\s*=/i, f);
    assert.doesNotMatch(t, /\sstyle\s*=\s*["']/i, f);
  }
  assert.doesNotMatch(pub('index.html'), /<script(?![^>]*\bsrc=)/i);
});
