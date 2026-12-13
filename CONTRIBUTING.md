# Contributing to BriefReady

Thank you for helping improve BriefReady. Every contribution must preserve the project's core invariants:

1. **Nothing appears as fact unless the client's own words say so.** Every `STATED` point must be backed by a verifiable quote.
2. **Zero runtime dependencies.** Keep `public/` plain static HTML/CSS/JS and `api/` + `lib/` dependency-free Node.js.
3. **Strict CSP & privacy.** No inline `<script>`, inline `style="..."`, `on*=` handlers, cookies, analytics, or `localStorage`/`sessionStorage`/`indexedDB`.
4. **Frontend/backend parity.** Keep `norm`/`find` in `public/app.js` equivalent to `norm`/`locate` in `lib/propose.js`.

## Local setup

Requires Node.js 18 or newer (`npm install` is not needed):

```bash
npm start      # static frontend on http://localhost:3000
npm test       # unit/integration tests + eval gate
npm run eval   # golden-set evaluation summary
```

## Making changes

1. Fork the repository and create a branch from `main`.
2. Make focused changes following existing style and add JSDoc comments for new public/core functions.
3. If you change rules or cues in `public/app.js`, add regression tests in `tests/` and update `eval/golden.json` + `eval/results.json` (`npm run eval:json`) without overfitting held-out cases.
4. Ensure `npm test` passes completely before opening a pull request.
