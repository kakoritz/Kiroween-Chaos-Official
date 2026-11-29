# Views and one menu: tasks and game plan

Rules for the build: commit and push to `main`; small commits, one batch each; run only the touched test file while working; `npm run verify` once before each push; no demo or media work.

## Phase 0: spec
- [x] **VM-1** Requirements, design, tasks (this spec).
- [x] **VM-2** Enemy minimum time on screen (R7.1), tests.

## Phase 1: registry and Menu (about 1 day)
- [x] **VM-3** `src/menu/registry.ts` with `register`, `byGroup`, `search`; unit tests.
- [x] **VM-4** `src/menu/prefs.ts` (view, advanced, panels); tests with blocked storage.
- [x] **VM-5** Menu button and grouped list; keyboard and Esc.
- [x] **VM-6** Ctrl+K palette.
- [x] **VM-7** Register every current header action (apps, packs, ramp, patterns, tour, sound, shortcuts, settings, help). Old buttons stay until VM-8.
- [x] **VM-8** Remove old header buttons batch by batch; header shows Play/Stop, dial, view switch, Menu.
- Gate: first-screen control count at most 8; `tools/e2e.mjs` green.

## Phase 2: views (about 1 day)
- [x] **VM-9** Panel interface and panel registry; wrap ledger, ticker, lane table, casebook, rank board.
- [x] **VM-10** `VIEWS` table, `applyView`, hash and saved choice, narrow fallback.
- [x] **VM-11** Header switch and keys 1 to 4; per-panel close; Menu toggles.
- [x] **VM-12** Pause drawing when the canvas is hidden; events keep flowing.
- Gate: switching views mid-wave loses no events (test with the replay of a recorded run).

## Phase 3: front door and Chain Wizard (one day)
- [x] **VM-13** Door replaces the five start buttons; return visit skips it.
- [x] **VM-14** Hosted page check with the door.
- [x] **VM-15** Chain Wizard: five block groups, example loaded, one Test button, More section.
- Gate: Chain Wizard first screen at most 12 controls.

## Phase 4: guards and the bug pass (half a day)
- [x] **VM-16** Control-count test in headless Chrome (R6.1) wired into `verify`.
- [x] **VM-17** Header-button-has-entry test (R6.2).
- [x] **VM-18** Click every control in each view; list dead buttons and page errors; fix.
- [x] **VM-19** Enemy time follows the speed dial; last-enemy hover in the lane log (R7.2).
- [x] **VM-20** Update README, `docs/JUDGE-CHECK.md`, `docs/START-HERE.md` (30-second path), spec count in the story.

## Order and stop points
VM-3 to VM-8, then stop and show the owner the new header. VM-9 to VM-12, stop and show Both/Game/Logs. Then Phase 3 and 4. Each stop is a screenshot-free check by control count; the owner decides whether to continue.

## Budget (token and time)
About 3.5 days of work. Use no sub-agents unless a read is large; if one is needed, pass `model` (haiku to read, sonnet to write). Do not re-clone the repo between steps; check the scratch folder first.

See `inventory.md` for the control table, per-task acceptance and the test plan.

Built notes: Ctrl+K search lives inside the Menu (one file, `src/menu/menu.ts`). Old header items stay in the page, hidden, so their handlers work unchanged. Keys 1 to 9 already send chaos to a lane, so views use `V` to cycle (Game, Both, Logs) and Focus is in the Menu. Logs view hides the canvas; the scene keeps running (VM-12 drawing pause not done). Panels close buttons (VM-9, VM-11 part) not done.

Phase 3-4 notes: `tools/ui-budget.mjs` (`npm run ui:budget`, needs `npm run build:hosted`) counts controls (splash 4, header 7, Game 15, Both and Logs 20) and clicks every Menu item that stays on the page with zero page errors. Chain Wizard blocks are 5 accordion groups (first open), first example loads on open. Panels have close buttons; Menu has Show all panels. Open: VM-12 (pause drawing in Logs), VM-19 (enemy minimum follows the speed dial), VM-17 as a unit test.

Last items: Logs view skips canvas drawing (VM-12); enemy minimum is 1.8 s at speed 1 and halves at most as speed rises (`minShowMs`, VM-19); `test/menu-coverage.test.ts` fails if a header button has no Menu entry (VM-17).
