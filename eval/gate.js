// CI gate: fails the build if faithfulness or recall drops below the published thresholds.
const { execFileSync } = require('node:child_process'), path = require('node:path');
const r = JSON.parse(execFileSync('node', [path.join(__dirname, 'run.js'), '--json'], { encoding: 'utf8' }));
const pct = (s) => parseFloat((String(s).match(/\(([\d.]+)%\)/) || [])[1]);
const checks = [
  ['False-STATED rate', pct(r.falseStated), (v) => v <= 3, '<= 3%'],
  ['Stated recall', pct(r.statedRecall), (v) => v >= 80, '>= 80%'],
  ['Unclear recall', pct(r.unclearRecall), (v) => v >= 90, '>= 90%'],
  ['P1 gap recall', pct(r.p1GapRecall), (v) => v >= 90, '>= 90%'],
  ['Rules quote verification', pct(r.rulesQuoteVerification), (v) => v === 100, '100%'],
  ['Auto-accepted points', r.autoAcceptedPoints, (v) => v === 0, '0'],
];
let bad = 0;
console.log(`Eval gate on ${r.requests} requests`);
for (const [n, v, ok, t] of checks) { const pass = ok(v); if (!pass) bad++; console.log(`${pass ? 'PASS' : 'FAIL'}  ${n}: ${v} (needs ${t})`); }
process.exit(bad ? 1 : 0);
