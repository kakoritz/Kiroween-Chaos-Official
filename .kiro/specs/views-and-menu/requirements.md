# Views and one menu: requirements

Goal: a judge understands the arena in 30 seconds. Anyone can show only the game, only the logs, or both. Nothing in `contract/` changes. Demo scripts, campaign nights, tournament rounds and the hosted recorded runs behave as before.

## Measured problem
| Page | Visible controls today |
|---|---|
| Arena, first screen | 30 buttons |
| Arena, after splash | 24 buttons |
| Chain Wizard | 34 buttons, 4 menus, 11 fields |
| Workflow Lab | 13 buttons, 10 menus, 30 fields |

## R1. One list of controls
1. Every header, menu and shortcut action is one entry in one registry (`src/menu/registry.ts`): `id`, `label`, `group`, `level` (basic or advanced), `views`, optional `key`, `run`.
2. The Menu, the Ctrl+K search and the Shortcuts card all read the registry. No second list exists.
3. Adding a feature means adding one entry. No edit to `main.ts` header markup.

## R2. Header holds four things
1. The header shows: Play/Stop, the intensity dial, the view switch, Menu.
2. Apps, packs, ramp, patterns, tour, sound, shortcuts, settings and help live in Menu, in five groups: Play, Watch, Test, Share, Settings.
3. Entries marked advanced show only when "Show advanced" is on. The choice is saved.
4. Apps become one drop-down. Packs sit under Settings.

## R3. Views
1. Four views: **Game** (arena, rank board, dial), **Logs** (ledger, ticker, lane table, casebook), **Both** (arena plus a slim log strip; the default), **Focus** (one lane full size with its own log).
2. A switch in the header and keys `1`, `2`, `3`, `4` change the view. The choice is saved (`haunt.view`).
3. `#view=logs` opens a view directly. A bad value falls back to Both.
4. A panel has `id`, `mount(el)`, `onEvent(ev)`, `minSize`. A view is a list of panel ids, held as data. A new panel registers itself.
5. Every panel has its own close button. A closed panel stays closed until the Menu turns it on.
6. Hidden panels keep receiving events, so switching back shows current state with no gap.

## R4. Front door
1. First visit shows one big button, **Watch it break**, and two small links: **Test your own app** and **Play the game**.
2. The five start buttons are gone. Skip stays. A return visit skips the door.
3. The hosted page keeps working with no server (recorded runs).

## R5. Chain Wizard
1. Blocks sit in five groups, one open at a time. An example chain loads on open.
2. One **Test** button. Protections, Import flow, Own attacks, Compare and Report sit under **More**.

## R6. Budgets and guards
1. A test counts visible controls in headless Chrome: first screen at most 8, any view at most 15, Chain Wizard first screen at most 12.
2. A test fails if a header button has no registry entry.
3. Keyboard: every Menu entry is reachable by Tab and by Ctrl+K. Focus never traps. Reduced motion is respected.
4. Narrow screens (under 820 px) show one view at a time; the switch stays.

## R7. Enemy time on screen (built in `bb4edde`)
1. An enemy stays at least 1.8 s after it appears (`MIN_SHOW_MS`).
2. Open: scale the minimum by the speed dial; keep the last enemy's name and fault in the lane log hover.

## Out of scope
New game rules, contract changes, new fault types, demo or video work.
