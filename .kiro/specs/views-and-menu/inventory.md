# Views and one menu: control inventory

Every control on the arena header today, and where it goes. Source: `packages/arena-ui/app/main.ts` header markup.

| Today | New home | Group | Level |
|---|---|---|---|
| App switch (Orders, Playback, Stream, Coffee Shop, Pizza) | one drop-down in Menu | Play | basic |
| Pack switch (Default, Stream pack, Desk) | Menu, Settings | Settings | advanced |
| Chaos mode (`#chaos-mode`, random or manual) | Menu, Play | Play | advanced |
| Intensity dial | stays in header | Play | basic |
| Wave label, round indicator, total score | stay in header (read-only text) | none | basic |
| Tour | Menu | Watch | basic |
| Keys button | Menu ("Shortcuts"), key `?` | Settings | basic |
| Patterns | Menu | Watch | advanced |
| Chaos (Live Chaos / monkey) | Menu | Test | advanced |
| `?` state legend | Menu ("What do R J I B Q mean") | Watch | basic |
| Gear (pace, speed, sound, motion) | Menu, Settings | Settings | basic |
| Mute | Menu, Settings; the key `M` stays | Settings | basic |
| Stop demo | header Play/Stop | Play | basic |
| Next wave | header Play/Stop (shows when a wave is in review) | Play | basic |
| Play demo | header Play/Stop | Play | basic |
| Splash: 5 start buttons | one door: Watch it break | Play | basic |
| Splash: Skip, How it works | door small links | Play | basic |
| Lane buttons (5) | Focus view | Watch | basic |
| Ramp, Stream pack, Desk | Menu (Play, Settings) | Play | advanced |
| Ledger, Rank board, Ticker, Casebook | panels in Logs and Both | Watch | basic |
| Chain Wizard link | Menu, Test | Test | basic |
| Workflow Lab link | Menu, Test | Test | advanced |
| Report link | Menu, Share | Share | basic |

Result: header = Play/Stop, dial, view switch, Menu, plus read-only text.

## Acceptance per task
| Task | Done when |
|---|---|
| VM-3 | registry unit tests: register, duplicate id throws, group order, search ranks label hits first |
| VM-4 | prefs tests: read default, write, blocked storage returns defaults and does not throw |
| VM-5 | Menu opens on click and `m`; arrows move; Esc closes and returns focus |
| VM-6 | Ctrl+K opens; typing "pat" finds Patterns; Enter runs it |
| VM-7 | every row above has a registry entry; test lists header ids and fails on a missing entry |
| VM-8 | control-count test passes: first screen at most 8 |
| VM-9 | each panel mounts and unmounts with no leaks; events reach hidden panels |
| VM-10 | `#view=logs` opens Logs; `#view=bad` opens Both; narrow screen shows one view |
| VM-11 | keys 1 to 4 switch; closing a panel survives reload |
| VM-12 | canvas hidden means no draw calls; switching back is at the current state |
| VM-13 | door shows once; return visit skips; hosted page still plays recorded runs |
| VM-15 | Chain Wizard first screen at most 12 controls; example result visible on load |
| VM-16 to VM-18 | headless Chrome clicks every control in each view: zero page errors, zero dead buttons |
| VM-19 | enemy minimum scales with the speed dial; hover shows last enemy |
| VM-20 | README and START-HERE give a 30-second path; story spec count matches |

## Test plan (token-cheap)
- While building a batch: run only that batch's test file.
- Before each push: `npm run verify` once.
- Headless Chrome checks (`tools/e2e.mjs`, `tools/hosted-check.mjs`): once per phase gate, not per commit.
