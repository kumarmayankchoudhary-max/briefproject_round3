# How to use this repository

BriefReady turns one pasted client request into a labelled review (STATED, UNCLEAR, MISSING, each with the client's quote), then a checklist, a draft brief, and a question sheet. This guide covers using the app, running it, testing it, evaluating it, and changing it.

## 1. Use the app (no setup)
Open the live demo linked in the README, or run it locally (section 2). The page has eight steps:
1. **Paste the request** (up to 6,000 characters). Optionally pick a **request type** (website, app, design) to tune the first questions. Press **Review request**, or **Load example** to try it. Pasted email headers, quoted replies, signatures and chat timestamps are cleaned first, and a notice names what was removed.
2. **Review** each point. Everything starts as *Proposed*. Accept, edit or delete points. **Accept all stated points** accepts only STATED ones.
3. **Decision slots.** A slot with no stated point is MISSING. Tick N/A to dismiss one.
4. **Add proof or an assumption.** Select a phrase in the original to make a STATED point. A phrase not found in the original becomes "my assumption".
5. **Checklist** and **draft brief** are built from accepted points only. Both are editable. Copy them out.
6. **Questions for the client.** Edit or remove them, then copy P1 only or all.
7. **Client replied?** Paste the client's answers. New points are checked like the originals and shown as Proposed, with a "what changed" panel. Accept what you agree with, and the brief and questions update.
8. **Question sheet and export.** Copy or download the sheet and brief as Markdown, or print them (use the browser's "Save as PDF").

Nothing is stored. Rules-only mode sends nothing off your device. Every brief is a draft, not a contract or legal advice.

## 2. Run it locally
Requires Node 18 or newer. There is no `npm install` step and no runtime dependency.
```bash
git clone https://github.com/kumarmayankchoudhary-max/briefproject_round3.git && cd briefproject_round3
npm start        # static site at http://localhost:3000, rules-only mode
npm run dev      # Vercel dev server: also serves /api/propose, needed to try AI mode
```
`npm start` has no backend, so the AI option stays hidden. For AI mode copy `.env.example` to `.env.local`, set `ANTHROPIC_API_KEY`, and run `npm run dev`. AI mode has never been run against the real model, so call `/api/health` and then try one request before relying on it.

## 3. Test and check
| Command | What it does |
|---|---|
| `npm test` | Runs every `tests/*.test.js`, then the eval gate. Counts are in `docs/ROUND3.md`. |
| `npm run eval` | Prints metrics from the rules engine over `eval/golden.json`. |
| `npm run eval:json` | Same, as JSON. Redirect into `eval/results.json` after any rule change and commit it. |
| `npm run eval:gate` | Fails if false-STATED, recall, quote verification or auto-accept thresholds are missed. |
| `npm run eval:live` | Runs the real model over the golden set. Needs `ANTHROPIC_API_KEY`; writes `eval/live-results.json`. Not yet run. |
| `npm run testers` | Summarises `eval/tester-log.csv` (copy `tester-log-template.csv`). Reports "no data" if absent. |

## 4. Deploy
Push to GitHub, import the repo in Vercel (framework preset **Other**, empty build command), add environment variables if you want AI mode, and deploy. Full steps and the pre-AI checklist (spending cap, model ID, WAF rate-limit rule) are in the README.

## 5. Change it
- **Rules and cues:** `public/app.js` (`scan`, `cues`, slot list `SL`). Round 3 features: `public/round3.js`.
- **Backend:** `lib/propose.js` (prompt, schema, quote check), `api/propose.js` (HTTP, limits, error codes).
- **Add an evaluation request:** append an entry to `eval/golden.json` (keep its 2-space style and trailing newline), run `npm run eval`, then `npm test`. Label it before looking at the engine's output. Do not tune a rule on a request you still call held-out.
- **Keep these invariants** (tests enforce most of them): no runtime dependencies; no inline scripts, styles or `on*=` handlers; no browser storage; every point starts Proposed; the AI path stays opt-in with a rules-only fallback; `norm`, `find` and the server's `locate` stay equivalent.

## 6. Where things are
`README.md` (overview and deploy), `docs/ROUND3.md` (release notes, counts, open items), `docs/EVALUATION.md` (method and results), `docs/SUBMISSION.md`, `SECURITY.md` (threat model), `.env.example` (settings).
