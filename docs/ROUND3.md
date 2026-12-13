# BriefReady Round 3 (v0.4.1): release notes, counts, open items
This file is the single source for counts. Other docs link here.

## Counts (from a local run)
- `npm test`: 71 tests passing (`tests/*.test.js`), then `eval/gate.js`.
- Golden set: 34 requests. False-STATED 1/104 (1%), stated recall 96/112 (85.7%), unclear recall 42/42 (100%), P1 gap recall 95/97 (97.9%). See docs/EVALUATION.md for what changed and what is not held-out.

## Features (Round 3)
Client-reply loop (step 6), cleanPaste with named categories, question sheet (step 7), Markdown export and print (steps 7 and 8), request-type picker, CI eval gate, `eval/live.js`, Node 18 and 22 CI matrix, structured `invalid_model` detection, separate not-found and deduplicated counters, a visible "suggested points matched existing items" line, privacy and CSP invariant test.

## Changes from the plan
- Print uses the browser's "Save as PDF", keeping zero dependencies and the strict CSP.
- Subject lines are kept by cleanPaste (they often carry scope), a deliberate narrowing of "strip subject".
- Property tests and a browser end-to-end test are not done (they need dev dependencies).

## Not done or not verified
- Publishing: this release exists only as a local copy. It still has to be pushed to main and redeployed on Vercel.
- The AI path has never been run against the real model. `npm run eval:live` exists but has not been run, so no AI numbers are published.
- No second-labeller audit has happened. The `H02` label was corrected after the eval flagged it (see docs/EVALUATION.md), so H01 and H02 still need independent review.
- No real-browser smoke test, keyboard or screen-reader pass, or print-preview check has been done. Accessibility is not claimed.
- R16 (Hinglish) remains a known false-STATED case.
- No tester sessions have been run. The npm test glob uses shell expansion (fine on Linux and macOS CI, untested on Windows).
