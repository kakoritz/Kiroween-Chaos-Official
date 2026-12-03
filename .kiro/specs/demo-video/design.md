# Demo video v2: design

| Part | File | Job |
|---|---|---|
| Script source | `submission/video/tools/scenes.json` | id, source, on-screen action, caption, narration per scene |
| Readable script | `submission/video/script.md` | Table plus exact narration, with an estimated time |
| Screens | `tools/demo-shots.mjs` | Headless Chrome on `dist/hosted`; one PNG per scene (1600x900) |
| Stills | `submission/video/stills/*.png` | The nine screens |
| Voice and render | `submission/video/tools/{tts,capture,compose}.py` | Later step; `capture.py` selectors need updating for the new UI |

Scene map (estimate 2:50): s01 title, s02 lanes, s03 fail and recover, s04 dial and boss, s05 results, s06 tournament round card, s07 Chain Wizard, s08 Patterns and fix, s09 menu and log tabs, s10 end card.

Choices:
- Stills first. They prove each screen matches the words before any voice is made.
- The tournament run supplies the failure still (Reaper, red line, Cancelled), so no extra recording.
- Timing is words / 2.7 plus 1.7 s a scene until the voice is measured.

Known gaps: the round card quotes the old tier name in one line ("Rookie, died at..."); the Chain Wizard still says "rookie" in its result headings.
