# UX issues spec (living document)

Status: DRAFT. Nothing here is built. Adam adds and edits issues; implementation starts only when Adam says "implement". Then each issue becomes a task and is ticked here.

Goal: a judge understands what they see in 30 seconds, with no outside explanation.

## How to read an issue
`ID | what the user sees | why it is confusing | proposed fix | status`. Status: `open`, `agreed` (Adam approved the fix), `built`, `dropped`.

## Issues from Adam (confirmed)
| ID | What the user sees | Why it is confusing | Proposed fix | Status |
|---|---|---|---|---|
| UX-1 | Five circles marked R J I B Q under each skeleton's name | Single letters with no words. Nobody can tell they are safety gear, or why some are lit and some dim. The link between the game and the real fixes is lost. | Show the words (Retry, Journal, Idempotency, Breaker, Queue) or a one-line hint on the first lane; keep the legend at Menu | open |
| UX-2 | "A lot of things I don't understand" (said while testing `dev`) | Unknown. Adam to list each one. | Fill the candidate list below | open |
| UX-3 | Explanations came out in jargon ("idempotency", "breaker") | Words a judge will not know | Every label uses plain words first, the technical name second | open |

## Candidates to confirm (things on screen with no explanation; Adam to keep, cut or reword)
| ID | Where | Item |
|---|---|---|
| UX-4 | Lane card | Star counter and its rating word |
| UX-5 | Lane card, right side | `ORDER 1/5`, `repeats`, `parked`, tick and cross counts |
| UX-6 | Lane | Stage boxes (Account or login, Create order, ...) and their colors |
| UX-7 | Header | Intensity dial and `RAMP` |
| UX-8 | Header | `DEMO` and `BROWSER` pills |
| UX-9 | Bottom | Rank board columns: Score, Stars, Done/Lost, Dupes |
| UX-10 | Bottom | Ledger: Accts, Done |
| UX-11 | Bottom | Lane ticker lines (for example `missing_file hits Create order`) |
| UX-12 | Corner | `CC on` button |
| UX-13 | Arena | Monster names and what each one does |

## Rules for fixes
- One line of plain words beats a legend.
- A term appears with its meaning the first time it is seen.
- No fix adds a new button to the first screen (budget: header 8, Both view 22; `npm run ui:budget`).

## Open questions for Adam
1. Which of UX-4 to UX-13 confuse you most?
2. Words or icons for the gear: which reads better?
3. Is a 30-second guided pointer (arrows on first run) welcome, or too much?

## Change log
- 2026-11-29: created from the R J I B Q confusion; candidates UX-4 to UX-13 are my guesses.
