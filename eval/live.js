// Live AI evaluation: runs the REAL model over eval/golden.json and measures how many proposed
// quotes survive the server and browser trust gate. Needs ANTHROPIC_API_KEY. Usage: node eval/live.js [--limit N]
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { propose } = require('../lib/propose');
const key = process.env.ANTHROPIC_API_KEY, model = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
if (!key) { console.error('Set ANTHROPIC_API_KEY to run the live evaluation.'); process.exit(2); }
const li = process.argv.indexOf('--limit'), lim = li > -1 ? +process.argv[li + 1] : Infinity;
const ctx = vm.createContext({ console, document: { getElementById: () => ({ innerHTML: '', value: '' }) } });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8'), ctx);
const golden = JSON.parse(fs.readFileSync(path.join(__dirname, 'golden.json'), 'utf8')).slice(0, lim);
const N = (s) => s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
const T = { requests: 0, returned: 0, serverDropped: 0, notFound: 0, deduped: 0, passed: 0, aiStated: 0, aiStatedUnexpected: 0, errors: 0 };
(async () => {
  for (const g of golden) {
    try {
      const out = await propose(g.text, { fetchImpl: fetch, key, model, timeoutMs: 20000 });
      T.requests++; T.serverDropped += (out.dropped || []).length; T.returned += out.points.length + (out.dropped || []).length;
      ctx.__t = g.text; vm.runInContext('S=fresh(__t)', ctx);
      for (const p of out.points) {
        ctx.__sx = { notFound: 0, deduped: 0 }; ctx.__c = { quote: p.quote, at: p.at, label: p.label, slot: p.slot, kind: 'item', src: 'ai', pol: p.polarity };
        const r = JSON.parse(vm.runInContext('JSON.stringify(mk(__c,__sx)||null)', ctx));
        T.notFound += ctx.__sx.notFound; T.deduped += ctx.__sx.deduped;
        if (!r) continue;
        T.passed++;
        if (r.label === 'STATED') { T.aiStated++; if (!g.expect.stated.some((e) => N(e.q).includes(N(r.quote)) || N(r.quote).includes(N(e.q)))) T.aiStatedUnexpected++; }
      }
    } catch (e) { T.errors++; console.error(g.id, e.name, e.message); }
    await new Promise((r) => setTimeout(r, 1000));
  }
  const pct = (k) => (T.returned ? +(100 * k / T.returned).toFixed(1) : null);
  const res = { model, date: new Date().toISOString(), ...T, quoteFoundRate: pct(T.returned - T.serverDropped - T.notFound), addedRate: pct(T.passed),
    note: 'quoteFoundRate = share of proposed quotes found in the request text (server and browser checks; deduped points count as found). addedRate = share that became new review points. aiStatedUnexpected counts STATED points that match no expected stated quote in the single-labeller golden set; review them by hand.' };
  fs.writeFileSync(path.join(__dirname, 'live-results.json'), JSON.stringify(res, null, 2)); console.log(res);
})();
