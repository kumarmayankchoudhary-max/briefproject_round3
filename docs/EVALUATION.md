# Evaluation

Everything here is reproducible: `npm test` and `npm run eval`.

## Golden set
`eval/golden.json`: 32 synthetic requests (no real client data). 15 are the **spot set** (`"set": "spot"`), 7 are the original **regression set** (`R01`–`R07`), and 10 (`R08`–`R17`) are **unseen regression** requests added afterwards without tuning rules to them. Each records expected Stated phrases and slots, Unclear phrases, P1 gaps, exclusions, must-not-be-Stated phrases, N/A slots and whether the language banner should show.

Caveats: labels were drafted with an AI assistant and have one labeller. Audit them. Rules were tuned on spot-set failures and later updated for the 6 unclear misses (`before the end of March`, `before the summer`, `the shop`, `friendly` from `R04`, `easy to use` and `all the usual features` from `R07` — all genuine rules gaps). Because phrases from `R04` and `R07` informed those rules, **only `R08`–`R17` are strictly unseen**. In `R01`, `"Android"` was added to the expected `platform` labels after verifying the engine tagged it accurately (a label fix, not a rules change).

## Metrics (leading with the regression set; R08–R17 strictly unseen)
| Metric | Regression (`R01`–`R17`, 17; `R08`–`R17` unseen) | Spot (15, tuned) | All 32 |
| --- | --- | --- | --- |
| False-Stated | 2/58 (3.4%: `R13` co-founder cue, `R16` Hinglish) | 0/39 (0%) | 2/97 (2.1%) |
| Stated recall | 54/64 (84.4%) | 34/40 (85.0%) | 88/104 (84.6%) |
| Unclear recall (target 90%) | 20/21 (95.2%) | 19/19 (100%) | 39/40 (97.5%) |
| P1 gap recall | 42/44 (95.5%) | 48/48 (100%) | 90/92 (97.8%, 8 extra Missing slots) |
| Mixed-language banner | 1/1 | 2/2 | 3/3 |

Time to usable brief, question send rate and edit rate are **not measured**: no tester sessions have taken place. Record real sessions in `eval/tester-log.csv` (copy `eval/tester-log-template.csv`) and run `npm run testers`.

## Trust-gate fixtures
`eval/run.js` replays 6 authored candidate points (3 invented, 3 real with whitespace, case or smart-quote differences) through the verifier: 6/6 correct. This tests the gate, not a model: AI mode has not been run against the real model.

## Re-running
```bash
npm test             # automated tests (count and results: docs/ROUND3.md) (frontend and backend)
npm run eval         # all 32 requests, table and details
node eval/run.js --set regression
node eval/run.js --set spot
npm run eval:json    # writes eval/results.json
```

## Round 3 re-run (38 requests, rules only)
Earlier tables above are the Round 2 submission snapshot (32 requests). Current `npm run eval` output across **38 requests** (`S01`–`S15`, `R01`–`R20`, `H01`–`H03`): false-STATED `1/117 (0.9%)`, stated recall `108/122 (88.5%)`, unclear recall `44/44 (100%)`, P1 gap recall `107/109 (98.2%)`, rules quote verification `166/166 (100%)`.

- **Added in v0.4.1 (`R18`–`R20`, `H03`):** `R18` (sarcasm/hyperbole cue), `R19` (bare feature list: `booking`, `newsletter`), `R20` (explicit exclusion + deliverables), and `H03` (third-party `consultant` cue).
- **R13 change:** a third-party cue (co-founder, founder, colleague, friend, developer, agency, partner, consultant, advisor, investor, mentor followed by a suggesting verb, within the 40-character window before the quote) now makes such a point UNCLEAR. R13 informed this change, so it is no longer a held-out case.
- **Held-out for that class:** `H01` and `H02` were written for the same failure class after the cue existed. They test the class, not unseen generalisation.
- **H02 label corrected after review:** the first H02 label omitted "website" to scope, although the client wrote "We need a website". The eval flagged it as false-STATED; a reviewer confirmed the label was wrong and `{"q": "website", "slot": "scope"}` was added. The correction was made after seeing the output, so a second labeller should still audit H01 and H02.
- **R16 (Hinglish):** still a known limitation. No rule was added.
- The AI path has never been run against the real model, so no AI numbers are published.

## Live evaluation metrics (definitions only; not yet run)
The AI path has never been run against the real model, so there are no live numbers. When the first `eval/live-results.json` is committed it reports:
- `quoteFoundRate` = (returned − serverDropped − notFound) / returned: the share of model-proposed quotes found in the request text after normalisation. Points skipped for overlapping an existing point count as found.
- `addedRate` = passed / returned: the share that became new review points (found and not overlapping).
- `serverDropped`, `notFound`, `deduped`: the raw counts behind both rates.
- `aiStatedUnexpected`: STATED points that match no expected stated quote in the single-labeller golden set; review them by hand.
Neither rate says a point is correct. Faithfulness is measured separately as false-STATED.
