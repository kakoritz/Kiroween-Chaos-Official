# Views and one menu: design

## Parts
| Part | File | Job |
|---|---|---|
| Registry | `src/menu/registry.ts` | the one list of controls; `register(ctrl)`, `all()`, `byGroup()`, `search(q)` |
| Menu | `src/menu/menu.ts` | the button and grouped list; arrow keys; closes on Esc |
| Palette | `src/menu/palette.ts` | Ctrl+K search over the registry |
| Prefs | `src/menu/prefs.ts` | `haunt.view`, `haunt.advanced`, `haunt.panels` in localStorage; safe when storage is blocked |
| Panels | `src/views/panel.ts` | the panel interface and a registry of panels |
| Views | `src/views/views.ts` | `VIEWS: Record<ViewId, PanelId[]>`, `applyView()`, hash parsing, narrow fallback |
| Switch | `src/views/switch.ts` | the header segmented control and keys 1 to 4 |
| Door | `src/onboarding/door.ts` | replaces the five splash buttons |

## Flow
```
main.ts boot -> register(controls) -> prefs.read() -> applyView(view)
header click / key / Ctrl+K -> registry.run(id) -> host action (same code as today)
```
Controls keep calling the same host functions they call today. Only where the button lives changes. That keeps risk low and old tests valid.

## Panels and layout
- The 1920x1080 stage stays. A view sets which panels are visible and where: Game uses the full stage; Both gives the lower 25 percent to the log strip; Logs hides the arena canvas and shows log panels in a grid; Focus reuses the lane popup.
- The scene keeps simulating while hidden (R3.6). Only drawing is paused when the canvas is hidden, to save CPU.
- Narrow screens: one panel group at a time, the existing flow layout.

## Migration rule
Move controls in small batches, one registry group per commit. After each batch the old test and the control-count test must pass. Remove the old header markup only when its entry works from Menu and Ctrl+K.

## Risks
| Risk | Answer |
|---|---|
| Main screen changes, headless checks break | update `tools/e2e.mjs` selectors batch by batch; run it once per batch |
| Hidden panel loses events | panels subscribe to the event bus, not to the DOM |
| Hosted page regresses | `tools/hosted-check.mjs` after the door lands |
| Judges miss advanced tools | Menu shows "Show advanced" at the bottom; README lists them |
