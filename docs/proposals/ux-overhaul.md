# UX overhaul spec: one story, few choices

Status: BUILT on `dev` (phases A to F). The nav rail became a hamburger menu at the top right (Adam: menus top right, not an overlay); Logs are a tab window at the bottom (Ticker, Ledger, Ranks). Door is a game-style title screen: three mode tiles, one selected, then Start. Casebook is inside Patterns. Original text kept below.

Was: SPEC, nothing built. Builds only when Adam says "implement". Replaces the header Menu and Game / Both / Logs work. Related: `ux-issues.md` (UX-1 to UX-15).

## The one idea
A first-time visitor should say, after 30 seconds: "A bot crashes and charges twice. This game attacks bots to find that. Safety gear fixes it."

Rule for every screen: one job, one main choice, plain words.

## The journey (four steps, no more)
```
 1 DOOR + MODE      2 WATCH             3 RESULT             4 NEXT
 Start -> popup:    lanes run, short -> one card: who     -> switch mode
 Showcase           captions tell the   failed, why, and     (Your own bot =
 Tournament         story               what gear to add     Chain Wizard)
 Your own bot
```
Everything else (Casebook, Patterns, Logs, Settings) is optional and lives in the nav rail. A visitor never has to open it.

## Screen 1: Door and the mode popup (Adam, 2026-11-29)
Tournament and Test my own bot are not links or sections. They are **modes**. The door asks for one mode, in a popup.

- The door shows the title, one line ("Bots crash halfway and repeat the work. We crash them on purpose.") and one button: **Start**.
- **Start** opens a popup with three modes, one line each:

| Mode | One line | What runs |
|---|---|---|
| **Showcase** | Watch the guided story (about 60 seconds) | the scripted hero run with captions |
| **Tournament** | Five bots race, the worst drops each round | rounds of 5, 4, 3, 2 lanes |
| **Your own bot** | Attack your own bot and get a grade | Chain Wizard in 3 steps |

- The chosen mode is saved and shown in the header as a small label. A **Mode** entry in the rail reopens the popup, so you can switch at any time.
- No Skip, no tour, no campaign link. (Campaign: a later mode, off for now.)
- The first mode is the scripted, coded show (Adam: it is the demo mode). The words "Hackathon" and "demo" are not used (demo sounds unfinished). Name: **Showcase** (decided by Adam).

## Screen 2: Watch (the arena)
- Header: title, Play/Stop, the dial. Three things.
- Nav rail on the left, collapsed to icons by default.
- Lane (Quiet lane, from UX-14): name, skeleton, monster, a row of dots for the stages, one progress bar. No scores, stars, counts or letters on the lane.
- Gear shown as five small icons that light up, with the word on hover. Words use plain names (see glossary).
- Captions at the bottom narrate in one sentence: "A monster hit Payment. Rookie has no Retry, so it failed."
- No bottom panels unless the Logs section is switched on.

## Screen 3: Result
After a wave, one card replaces the three panels:
- Per lane: **Survived** or **Failed**, and one reason.
- One sentence of advice: "Add Idempotency to stop double charges."
- Two buttons: **Run again** and **Test my bot**.
- The grade (A to F) is shown once here. No live scoring.

## Screen 4: Test my bot
- Chain Wizard as three steps on one screen: 1 Pick an example, 2 Press **Test**, 3 Read the grade and the advice.
- Blocks, protections, import, own attacks and compare sit under **More**.

## Nav rail (sections, each on or off)
| Section | What it shows | Default |
|---|---|---|
| Arena | the lanes | on |
| Logs | one log panel (ledger or ticker, chosen inside) | off |
| Casebook | lessons from runs | off |
| Patterns | recurring trouble and fix specs | off |
| Mode | reopens the mode popup (Showcase, Tournament, Your own bot) | link |
| Settings | pace, speed, sound, motion, pack, advanced, shortcuts, what the symbols mean | link |

- Each section is a module that registers itself (id, icon, label, panel). Adding one is one entry.
- On/off is saved. Several can be on side by side; the main area splits evenly.
- Phone: the rail is a bottom bar; one section at a time.
- Ctrl+K search stays.

## Glossary: plain words first
| Letter now | Plain name | Hover line |
|---|---|---|
| R | Retry | Tries a failed step again |
| J | Journal | Remembers finished steps after a crash |
| I | No double charge | Never repeats a payment |
| B | Pause on failure | Stops hammering something that is down |
| Q | Park and resume | Sets slow work aside and returns |
The technical names (Idempotency, Breaker, Queue) appear second, in the hover line.

## What is removed from the first screens
Tagline, DEMO and BROWSER pills, RAMP, CC button, Game / Both / Logs, Menu dropdown, bottom panels, per-lane score, stars, rating word, ORDER counts, the 10 stage boxes with words, props except two, five splash choices, Skip.

## Budgets (checked by `npm run ui:budget`)
| Screen | Controls |
|---|---|
| Door | 1 (Start) |
| Mode popup | 3 modes |
| Arena first view | 3 in the header, 7 in the rail |
| Result card | 2 |
| Chain Wizard first view | 5 |

## Test of success
Show it to someone for 30 seconds. They can say what it does and what to do next. Adam runs this test himself before approving.

## Build plan (after "implement"; commits to `dev`, verify green first)
| Phase | Work | Size |
|---|---|---|
| A | Door with one Start button and the three-mode popup; saved mode and header label | small |
| B | Quiet lane (dots, one bar, gear icons with plain words) | 1 day |
| C | Nav rail and section modules; remove header Menu and view switch | 1 day |
| D | Result card; captions as one sentence | 1 day |
| E | Chain Wizard three steps | half day |
| F | Budget test update; bug pass; docs and START-HERE | half day |
Stop after each phase so Adam can look.

## Decisions I made (change any)
1. Scoring: live scoring is gone from the lane; the grade shows on the Result card and in the report.
2. Tournament and Your own bot are modes chosen in one popup; Campaign is parked.
3. Words beat letters. The letters stay only as a hint on hover.

## Open questions
1. Gear: icons with words on hover, or the words always visible?

## Change log
- 2026-11-29: Adam: keep the name Showcase.
- 2026-11-29: Adam: the scripted mode is the demo, but not called demo or Hackathon. Renamed Showcase (working name).
- 2026-11-29: Adam: Tournament and Your own bot are modes, picked in a popup (Showcase, Tournament, Your own bot). Door and rail updated.
- 2026-11-29: created from Adam's request to streamline the whole experience, including the main screen.
