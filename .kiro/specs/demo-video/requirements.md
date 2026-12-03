# Demo video v2: requirements

Goal: a 3-minute video that shows the product as it is now (title screen with three modes, Agent 1 to 5, stage boxes, one menu, bottom log tabs). The first draft (`submission/video`, 2:50) showed the old screens.

## What the video must show
1. The title screen with the three modes and Start.
2. Five agents, same job, same crashes, with stage boxes.
3. One lane failing (Reaper, red line) and one recovering.
4. The intensity dial at 11 and the boss.
5. Plain results: Survived or Failed, and why.
6. Tournament: round over card, dropped lane, Casebook with recommended fix.
7. Your own agent: Chain Wizard, grade, blame.
8. Patterns, a fix spec, a rerun (recorded).
9. The one menu and the log tabs.
10. End card.

## Rules
- Total under 3:00 including the end card.
- Every capture is a recorded run of the real engine and says so. No live claim for anything recorded.
- The Chain Wizard grade is a model. The fix is recorded, not applied live.
- No personal info on screen or in files. No names of people.
- No new engine or contract changes. Shots come from the hosted build.
- Voice and video render are a later step (needs Kokoro, ffmpeg, a 5 GB venv).

## Done when
- `submission/video/tools/scenes.json` holds ten scenes and about 410 words.
- `submission/video/script.md` is generated from it with an estimate under 3:00.
- `submission/video/stills/` holds nine PNGs, one per screen scene, made by one command.
