# Kiroween Chaos: 3-minute demo video (v2, after the UX overhaul)

Estimated 2:49.96 (limit 3:00), 413 narration words at about 2.7 words a second plus 1.7 s between scenes. The real length is measured when the voice is made (`tools/tts.py`). Source of truth: `tools/scenes.json`; the table below is generated from it. Stills are in `stills/` (made by `node tools/demo-shots.mjs submission/video/stills`).

Tagline: Chaos engineering for AI agents, played as a haunted house.

Story in one line: pick a mode, watch five agents take the same crashes, see who survives and why, then test your own agent.

Honesty rules: every capture is a recorded run of the real engine and says so (the hosted page shows its own Recorded run banner). The fix is recorded, not applied live (`docs/proof/live-fix.md`). The Chain Wizard grade is a model. The hosted dial does not change a recording. No claim that the Power or Crew app is installed in a Kiro window.

| # | Time | Dur | Source | On-screen action | Caption (burned in) |
|---|---|---|---|---|---|
| 1 s01-open | 0:00.00 | ~21s | still:01-title | The title screen: three plain choices, Showcase, Tournament, Your own agent, and one Start button. | Kiroween Chaos: chaos engineering for AI agents, played as a haunted house. |
| 2 s02-showcase | 0:21.33 | ~22s | still:02-lanes | Showcase: five agents, same job, named Agent 1 to 5. Stage boxes show where each job is. Recorded run. | Five agents. The same job. The same crashes. |
| 3 s03-fail | 0:43.03 | ~24s | still:03-fail | One lane fails at Payment: red line, the Reaper walks it out. Another lane retries and recovers. | Agent 1 fails and stops. Agent 5 recovers and finishes. |
| 4 s04-dial | 1:06.95 | ~11s | still:04-dial | Dial set to 11 (THROW EVERYTHING), curse chips, then the boss warning and boss. On the local engine the dial changes the chaos live; the hosted page replays a recording and says so. | Intensity 11: THROW EVERYTHING. Recorded run. |
| 5 s05-result | 1:17.54 | ~17s | still:05-result | Mid-tournament lanes: each ends in one plain word, Survived or Failed; the Ticker says why (disk_full, order cancelled). | Plain results: Survived or Failed, and why. |
| 6 s06-tournament | 1:34.06 | ~16s | still:06-tournament | Round 1 of 4 is over: standings, the dropped lane with its cause, Casebook so far with Recommended fix. | Round 1 of 4: the weakest lane drops. The Casebook fills. |
| 7 s07-own | 1:50.20 | ~24s | still:07-own-agent | Chain Wizard (chain.html): example chain loaded, Test chain grade and blame list, Run in the arena. | Your own agent: build the chain, get a grade. |
| 8 s08-fix | 2:13.75 | ~19s | still:08-patterns | Patterns: Run, Mine, Apply, Rerun steps; fix spec written under .kiro/specs/ with lint ok; patterns table by cost. | Patterns, a fix spec, and a rerun of the same plan. Recorded run. |
| 9 s09-menu | 2:33.23 | ~12s | still:09-menu | Hamburger menu: modes, apps, logs tabs, settings. Bottom tabs: Ticker, Ledger, Ranks. Python Ticket Desk. | One menu. Logs in tabs. A second app in Python. |
| 10 s10-end | 2:44.93 | ~5s | card:end | End card: name, tagline, repo URL, Pages URL. | github.com/kakoritz/Kiroween-Chaos-Official |

## Narration (exact text)

**1. s01-open** (0:00.00)

Charged. Charged again. Companies are shipping AI agents faster than they can test them. So we made testing a game. This is Kiroween Chaos: chaos engineering for AI agents, played as a haunted house. Pick a mode, press Start. It is chaos engineering that anyone can watch, doing real testing in the background.

**2. s02-showcase** (0:21.33)

Showcase runs five agents on the same job. Every box is a stage: login, create order, payment, delivery. The same chaos hits every lane. A ghost drops a call. A reaper kills a process. Watch where each agent stands. This footage is a recorded run of the real engine, and the screen says so.

**3. s03-fail** (0:43.03)

Agent 1 crashes right after taking the money. It has no protection, so the job fails and the reaper escorts it out. Agent 5 keeps a journal, replays it, and skips the second charge. One charge, not two. That is the whole point. The ledger is the provider's own record, so the count is not our word. It is theirs.

**4. s04-dial** (1:06.95)

Turn the dial. At eleven, everything breaks at once. Then the lights flicker, and a boss takes out every lane. Surviving earns a bonus.

**5. s05-result** (1:17.54)

When a lane ends, it gets one plain word. Survived or failed. The ticker below says why: disk full, order cancelled, a timeout. No scores to decode. If it failed, it says where, and what protection would have saved it.

**6. s06-tournament** (1:34.06)

Tournament mode is a knockout. After each round, the weakest agent drops, and the card says exactly why. The prize is the casebook: every edge case, who met it, who solved it, what it cost, and the recommended fix.

**7. s07-own** (1:50.20)

Now your own agent. Describe its steps in the Chain Wizard, or paste a file. Test it for a grade and a blame list, then run it in the arena. The wizard grade is a model, so it is quick and needs no bot. Your agent is a program that makes calls. It never needs to import this repo.

**8. s08-fix** (2:13.75)

Patterns finds what keeps happening, and writes a fix spec, with evidence and a test. Kiro applies it with a review step. This one is recorded, not live: grade F, then grade A. The loop reruns the same seed, so the before and after are a fair comparison.

**9. s09-menu** (2:33.23)

Everything lives in one menu. Logs are tabs at the bottom. A second app, a Python ticket desk, runs on the same harness with no engine change.

**10. s10-end** (2:44.93)

Kiroween Chaos. Break your agents before the world does.
