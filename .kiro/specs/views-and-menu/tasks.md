# Views and one menu: tasks and game plan

Rules for the build: commit and push to `main`; small commits, one batch each; run only the touched test file while working; `npm run verify` once before each push; no demo or media work.

## Phase 0: spec
- [x] **VM-1** Requirements, design, tasks (this spec).
- [x] **VM-2** Enemy minimum time on screen (R7.1), tests.

## Phase 1: registry and Menu (about 1 day)
- [ ] **VM-3** `src/menu/registry.ts` with `register`, `byGroup`, `search`; unit tests.
- [ ] **VM-4** `src/menu/prefs.ts` (view, advanced, panels); tests with blocked storage.
- [ ] **VM-5** Menu button and grouped list; keyboard and Esc.
- [ ] **VM-6** Ctrl+K palette.
- [ ] **VM-7** Register every current header action (apps, packs, ramp, patterns, tour, sound, shortcuts, settings, help). Old buttons stay until VM-8.
- [ ] **VM-8** Remove old header buttons batch by batch; header shows Play/Stop, dial, view switch, Menu.
- Gate: first-screen control count at most 8; `tools/e2e.mjs` green.

## Phase 2: views (about 1 day)
- [ ] **VM-9** Panel interface and panel registry; wrap ledger, ticker, lane table, casebook, rank board.
- [ ] **VM-10** `VIEWS` table, `applyView`, hash and saved choice, narrow fallback.
- [ ] **VM-11** Header switch and keys 1 to 4; per-panel close; Menu toggles.
- [ ] **VM-12** Pause drawing when the canvas is hidden; events keep flowing.
- Gate: switching views mid-wave loses no events (test with the replay of a recorded run).

## Phase 3: front door and Chain Wizard (one day)
- [ ] **VM-13** Door replaces the five start buttons; return visit skips it.
- [ ] **VM-14** Hosted page check with the door.
- [ ] **VM-15** Chain Wizard: five block groups, example loaded, one Test button, More section.
- Gate: Chain Wizard first screen at most 12 controls.

## Phase 4: guards and the bug pass (half a day)
- [ ] **VM-16** Control-count test in headless Chrome (R6.1) wired into `verify`.
- [ ] **VM-17** Header-button-has-entry test (R6.2).
- [ ] **VM-18** Click every control in each view; list dead buttons and page errors; fix.
- [ ] **VM-19** Enemy time follows the speed dial; last-enemy hover in the lane log (R7.2).
- [ ] **VM-20** Update README, `docs/JUDGE-CHECK.md`, `docs/START-HERE.md` (30-second path), spec count in the story.

## Order and stop points
VM-3 to VM-8, then stop and show the owner the new header. VM-9 to VM-12, stop and show Both/Game/Logs. Then Phase 3 and 4. Each stop is a screenshot-free check by control count; the owner decides whether to continue.

## Budget (token and time)
About 3.5 days of work. Use no sub-agents unless a read is large; if one is needed, pass `model` (haiku to read, sonnet to write). Do not re-clone the repo between steps; check the scratch folder first.

See `inventory.md` for the control table, per-task acceptance and the test plan.
