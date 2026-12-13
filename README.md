# BriefReady

[![Tests](https://github.com/kumarmayankchoudhary-max/briefproject_round3/actions/workflows/test.yml/badge.svg)](https://github.com/kumarmayankchoudhary-max/briefproject_round3/actions/workflows/test.yml)
[![Live Demo](https://img.shields.io/badge/Vercel-Live%20Demo-black?logo=vercel)](https://briefprojectround3.vercel.app)
[![API Health](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fbriefprojectround3.vercel.app%2Fapi%2Fhealth&query=%24.ok&label=api%2Fhealth&color=brightgreen)](https://briefprojectround3.vercel.app/api/health)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Live demo:** https://briefprojectround3.vercel.app — **One pasted client request in. An honest, editable brief out.**

**Who is this for?** Freelance developers, small agencies, and project managers who receive messy emails or chat messages from clients and need a grounded, editable project brief plus clear follow-up questions before quoting or building.

![BriefReady UI preview](docs/preview.png)

## What it does
1. Open https://briefprojectround3.vercel.app (or run `npm start` locally).
2. Click **Load example** (or paste any messy client email/chat) and press **Review request**.
3. Inspect every extracted point alongside its exact quote, accept or edit what belongs, and export the checklist, draft brief, or client question sheet.
4. Default mode runs 100% in your browser with zero uploads; optional AI mode (when `ANTHROPIC_API_KEY` is set) routes through the same quote-verification trust gate.

## The rule

Nothing appears as fact unless the client's own words say so.

| Label | Meaning |
| --- | --- |
| `STATED` | Said explicitly and specifically, with the client's quote. **Not client-approved.** |
| `UNCLEAR` | Something was said but cannot be acted on ("simple", "ASAP", "Budget is flexible"). |
| `MISSING` | A decision the request never settles. Computed from a fixed list of 12 decision slots. |

Every brief line carries one tag: `client-stated`, `your edit`, or `to confirm`. Edits and assumptions can never be tagged `client-stated`.

## What is in v0.4.1 (Round 3)
- **Client-reply loop:** paste the client's answers; new points are checked like the originals, start Proposed, and a "what changed" panel shows slots that moved.
- **`cleanPaste`:** strips email headers (top block only), quoted replies, contact-style signatures, and chat timestamps, and names what it removed. Subject lines are kept.
- **Question sheet and exports:** plain-language tick-box sheet; brief and sheet download as Markdown or print to PDF; request-type picker.
- **Reliability & safety:** `npm test` runs `tests/*.test.js` and `eval/gate.js`. Counts and open items are in [docs/ROUND3.md](docs/ROUND3.md). **Note:** the optional AI path has not yet been run against a live Anthropic model (`ANTHROPIC_API_KEY` required).

**New here?** Read [docs/USAGE.md](docs/USAGE.md) for a walkthrough of every step, or see [CHANGELOG.md](CHANGELOG.md) for release history.

<details>
<summary><strong>Project layout</strong></summary>

```
public/            FRONTEND (static, no build step)
  index.html       markup
  styles.css       light and dark themes, mobile first
  app.js           rules engine, quote verifier, cue checker, review UI, generators, opt-in AI client
  round3.js        client-reply loop, cleanPaste, question sheet, .md export and print, request-type picker
api/               BACKEND (Vercel serverless functions, no dependencies)
  propose.js       POST /api/propose  -> quoted candidate points from the model
  health.js        GET  /api/health   -> { ok, ai } so the page knows whether to offer AI mode
lib/
  propose.js       prompt, strict schema validation, quote verification, provider call, retry
  ratelimit.js     per-IP and daily spending-cap counters (memory, or Upstash Redis if configured)
vercel.json        output directory, function timeout, security headers incl. CSP
.env.example       environment variables
tests/             logic, api, round3, hygiene, provider-error (npm test runs tests/*.test.js)
eval/              gate.js (CI thresholds), live.js (real-model run, needs a key), golden set (see docs/EVALUATION.md)
docs/              ROUND3.md, EVALUATION.md, USAGE.md, SUBMISSION.md, Round 2 PDF
```

</details>

<details>
<summary><strong>Run locally</strong></summary>

Requires Node 18 or newer. Zero runtime dependencies (`npm install` is not required).

```bash
npm start      # static frontend only (rules-only mode): http://localhost:3000
npm run dev    # frontend + API through the Vercel CLI; put your key in .env.local
npm test       # unit/integration tests + eval gate
npm run eval   # golden-set evaluation metrics
```

</details>

<details>
<summary><strong>Deploy to Vercel</strong></summary>

1. Push this repository to GitHub.
2. On vercel.com choose **Add New → Project**, import the repository.
3. Framework preset: **Other**. Leave Build Command empty (`vercel.json` already sets `outputDirectory` to `public`).
4. Optional AI mode: under **Environment Variables**, add `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`, `AI_RATE_LIMIT`, `AI_RATE_WINDOW_SEC`, `AI_DAILY_LIMIT`, `AI_MAX_TOKENS`, `AI_TIMEOUT_MS`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` — see [`.env.example`](.env.example)).
5. Press **Deploy**.

Without `ANTHROPIC_API_KEY`, the site runs in rules-only mode and hides the AI option.

Before enabling AI mode:
- Set a **spending cap** at the model provider, and configure `AI_DAILY_LIMIT` (default `200` requests/day per instance) + `AI_MAX_TOKENS` (capped at `3500`).
- Verify the model ID in the provider's documentation (`ANTHROPIC_MODEL`, default `claude-haiku-5-5`).
- Add a **Vercel WAF rate-limit rule** for `/api/propose`.

CLI alternative: `npx vercel` for a preview, `npx vercel --prod` for production.

</details>

<details>
<summary><strong>How it works &amp; API reference</strong></summary>

1. **Scan.** Regex rules in the browser find deliverables, features, dates, budgets, platforms, responsibilities, and vague terms.
2. **Opt-in AI.** If enabled and ticked, the page sends the text to `/api/propose`, which asks the model for points as strict JSON (`quote`, `slot`, `polarity`). The server drops any point whose quote is not in the text.
3. **Verify (trust gate).** The browser checks every point again and drops unverified quotes.
4. **Cue check.** Negation, hedges, conditions, past projects, third parties, sarcasm/hyperbole, and instruction-like text stop a point from being `STATED`.
5. **Review & generate.** Every point starts as Proposed; checklists, briefs, and questions are built only from accepted points.

### `POST /api/propose`
Request body: `{ "text": string, "acknowledged"?: boolean }`

| Status | Body | When |
| --- | --- | --- |
| `200` | `{ points, dropped, invalid, model }` | success; `points` carry `quote, at, label, slot, polarity` |
| `400` | `{ error: "empty" \| "too_long" }` | blank text or over 6,000 characters |
| `422` | `{ error: "sensitive_data" }` | email, phone-like or key-like text without `acknowledged: true` |
| `429` | `{ error: "rate_limited" \| "spending_cap_reached", fallback: true }` | per-IP or daily cap reached |
| `502` / `504` | `{ error: "bad_output" \| "provider_error" \| "invalid_model" \| "timeout", fallback: true }` | provider problems |
| `503` | `{ error: "ai_unconfigured", fallback: true }` | no API key |

The route is stateless, never logs request text or model output, and replies with `Cache-Control: no-store`.

</details>

## Privacy, security & contributing
- **Zero persistence:** no accounts, no database, no analytics, no cookies, no browser storage.
- **Strict CSP:** same-origin scripts/styles/connections, `nosniff`, `no-referrer`, `X-Frame-Options: DENY`, and no inline handlers.
- See [SECURITY.md](SECURITY.md) for vulnerability reporting and threat model, [CONTRIBUTING.md](CONTRIBUTING.md) for how to contribute, and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community standards.

## Known limitations & disclosures
- English only; regex rules miss phrasings outside the patterns (`"Payments via Razorpay"`, `"4 blog articles"`).
- **Sarcasm / tone:** obvious hyperbolic phrases (`"Sure, build us Facebook..."`) are flagged as unclear, though subtler sarcasm can still be missed.
- **Live AI evaluation:** `npm run eval:live` has not yet been run against a live Anthropic API key, so live AI quote-pass rate is unmeasured.
- **AI disclosure:** Round 2/3 code, tests, and synthetic golden requests were drafted with AI coding assistance and reviewed by the maintainer; sample requests contain no real client data.

MIT licence ([LICENSE](LICENSE)). Draft for your review. Not a contract or legal advice.
