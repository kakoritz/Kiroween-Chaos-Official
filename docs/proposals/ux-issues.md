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

## UX-14. Less is more: a Quiet lane (Adam, 2026-11-29)
Adam: it feels over-complicated, it is visual noise; if the scoring system is the cause, cut it.

Every thing a lane draws today, and a proposed verdict. Adam picks; nothing changes until "implement".

| Element on a lane | Verdict | Why |
|---|---|---|
| Skeleton and monster | keep | the game |
| Lane name | keep | who is who |
| Stage boxes (10 per lane, with words) | shrink to small dots, words on hover | most of the noise |
| One progress bar | keep | shows it is moving |
| Gear letters R J I B Q | hide by default, show on hover or in Focus | meaning is unclear (UX-1) |
| Score number | keep one number, shown at the end of the run | one result, not a live counter |
| Stars and rating word | cut from the lane (keep in the report) | scoring noise |
| ORDER 1/5, repeats, parked, tick and cross counts | cut from the lane (keep in Logs view) | numbers nobody asked for |
| Torch, door, barrel, bones, candles, cobwebs | keep two, drop the rest | mood without clutter |
| Lane number text | cut | the name is enough |
| Rank board, Ledger, Ticker (bottom) | one at a time, chosen in Logs | three panels at once is too much |

Result: a lane shows a name, a skeleton, a monster, a row of dots and one bar. One word for the outcome: Survived or Failed. Everything else is in Logs or Focus.

Scoring: keep it, but only as the end-of-run number and the report. Remove live scoring from the lanes. If Adam wants scoring gone entirely, the grade (A to F) from the report is the only result.

Menu gets one switch: **Detail: Quiet | Full**. Quiet is the default. Full brings back today's lane.

Status: open, waiting for Adam's picks.

## UX-15. A nav menu of sections, each on or off (Adam, 2026-11-29)
Adam: not a pile of buttons. A nav menu, with the parts of the product as sections you can turn on or off. Less noise; the premise is a visual guise of chaos engineering. (Supersedes the views-and-menu header; the Menu dropdown I built is a launcher of actions, not this.)

```
 left rail (icons + words)         main area (only what is on)
 +-------------+  +--------------------------------------------+
 | Arena     * |  |  [ the lanes: skeleton, monster, dots ]    |
 | Logs      * |  |                                            |
 | Casebook    |  |  [ one log panel, if Logs is on ]          |
 | Patterns    |  |                                            |
 | Tournament  |  +--------------------------------------------+
 | ----------- |   * = on. Click to switch a section on or off.
 | Test my bot |   Several can be on side by side.
 | Settings    |
 +-------------+
```
- Sections: Arena, Logs, Casebook, Patterns, Tournament, Test my bot (Chain Wizard and Lab), Settings. Each is a module that registers itself.
- On and off per section. Saved. Default on first visit: Arena only.
- Header shrinks to the title, Play/Stop and the dial. No pills, no RAMP, no CC button on screen; they move into Settings.
- Rail collapses to icons. On a phone it is a bottom bar.
- Replaces Game / Both / Logs and the Menu dropdown. Ctrl+K stays as search.
- Lane noise: see UX-14 (Quiet lane).

Status: open, waiting for "implement".

## UX-16. True failure: red line, Grim Reaper, no success door (Adam, 2026-11-29)
Adam: a lane dies, then seems to come back and finish. If the whole job truly fails it must not go to the door. Red line, reset, the Grim Reaper takes the skeleton away. The end-of-life event still fires, but with no success door.

Two different things, now shown differently:
| Case | Events | What you see |
|---|---|---|
| Crash, then recovery (Retry or Journal worked) | `process_dead` then `process_up`, order continues | grey ring counts the restart, then "Recovered" in green, then the walk goes on; the door only when the order is done |
| True failure (order cannot finish) | `order_failed` | red line across the lane, Failed word, the skeleton fades and the Grim Reaper escorts it away; no door ceremony; fresh skeleton at the start for the next order |

Status: built (`scene.ts`: escort, red line, Recovered label). The engine already sends no door ceremony for `order_failed`; only the drawing changed.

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
0. Quiet lane as above: yes, or cut more? Keep the end-of-run score, or no score at all?
1. Which of UX-4 to UX-13 confuse you most?
2. Words or icons for the gear: which reads better?
3. Is a 30-second guided pointer (arrows on first run) welcome, or too much?

## Change log
- 2026-11-29: added UX-15 (nav rail of sections, each on or off). The built Menu dropdown does not match what Adam asked for.
- 2026-11-29: added UX-14 (Quiet lane) after Adam said it is over-complicated and noisy.
- 2026-11-29: created from the R J I B Q confusion; candidates UX-4 to UX-13 are my guesses.
