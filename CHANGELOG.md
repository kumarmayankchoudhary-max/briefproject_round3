# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- UI screenshot preview ([`docs/preview.png`](docs/preview.png)) and badges in `README.md`.
- Community & governance docs: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, GitHub issue/PR templates, and `.github/dependabot.yml`.
- Programmatic AI spending-cap guards (`AI_DAILY_LIMIT` and `AI_MAX_TOKENS`) in `api/propose.js` and `lib/propose.js`.
- JSDoc comments for core functions across `public/app.js`, `public/round3.js`, `lib/propose.js`, and `api/propose.js`.
- Sarcasm/hyperbole cue detection, expanded third-party cues, and additional golden evaluation cases.

## [0.4.1] - 2026-12-14

### Added
- Client-reply loop (`public/round3.js`) with slot status diff ("What changed after client reply").
- `cleanPaste` furniture stripping (top-block email headers, quoted replies, contact signatures, chat timestamps) while keeping subject lines.
- Plain-language tick-box question sheet, Markdown `.md` export, print-to-PDF support, and request-type picker (`website`, `app`, `design`).
- CI eval gate (`eval/gate.js`), `eval/live.js` runner, and Node 18/22 GitHub Actions matrix.
- Structured `invalid_model` detection, separate `notFound`/`deduped` counters, and frontend privacy/CSP hygiene tests (`tests/hygiene.test.js`).

## [0.2.0] - 2026-12-05

### Added
- Initial Round 2 release: static frontend (`public/`), regex rules engine, quote verifier, cue checker, 12 decision slots, checklist/brief/question generators.
- Opt-in Anthropic AI proposal route (`api/propose.js`, `api/health.js`, `lib/propose.js`, `lib/ratelimit.js`) with strict schema validation and quote verification.
- Golden evaluation harness (`eval/run.js`, `eval/golden.json`) and automated unit/backend test suite.
