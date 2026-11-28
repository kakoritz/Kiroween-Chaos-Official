# Proposal: views and one menu

Status: spec only, nothing built yet. Goal: a judge sees few controls, and anyone can pick what to look at (game, logs, or both).

## Problems today

| Page | Visible controls |
|---|---|
| Arena, first screen | 30 buttons |
| Arena, after splash | 24 buttons |
| Chain Wizard | 34 buttons, 4 menus, 11 fields |
| Workflow Lab | 13 buttons, 10 menus, 30 fields |

Controls are wired by hand in `packages/arena-ui/app/main.ts`. Each new feature adds a button to the header.

## Design

### 1. One registry: `src/menu/registry.ts`

Every control is one entry. A new feature is one new entry.

```ts
interface Control {
  id: string;              // 'patterns', 'ramp', 'sound'
  label: string;
  group: 'Play' | 'Watch' | 'Test' | 'Share' | 'Settings';
  level: 'basic' | 'advanced';
  views: ViewId[];         // which views may show it
  key?: string;            // keyboard shortcut
  run(host: Host): void;
}
```

Three things read the registry. None of them keeps its own list.
- The **Menu** button (grouped list).
- The **Ctrl+K** search box (type to find any control).
- The **Shortcuts** help card.

### 2. Views (panels you turn on and off)

A view is a set of panels. Panels are modular: each has an id, a size and a close button.

| View | Panels shown | For |
|---|---|---|
| **Game** | arena, rank board, dial | the demo, the video |
| **Logs** | ledger, event ticker, lane table, casebook | people who read evidence |
| **Both** (default) | arena + a slim log strip at the bottom | most people |
| **Focus** | one lane, full size, its own log | debugging one run |

- A segmented switch in the header: `Game | Both | Logs`. Keys `1`, `2`, `3`.
- Each panel can also be hidden by its own `x`. The choice is saved in `localStorage` (`haunt.view`).
- Link `#view=logs` opens straight into a view. The hosted page keeps the default.
- A panel is a small class with `id`, `mount(el)`, `onEvent(ev)` and `minSize`. New panels register themselves; the view table above is data, not code.

### 3. Header: three things only

`[ Play / Stop ]  [ intensity dial ]  [ View switch ]  [ Menu ]`

Everything else moves into **Menu**: apps, packs, ramp, patterns, tour, sound, shortcuts, settings, help. Apps become one drop-down. Items marked `advanced` show only after the user turns on **Show advanced** (saved).

### 4. Front door (first visit only)

One big button: **Watch it break**. Two small links under it: **Test your own app** and **Play the game**. The five start buttons go away. Skip stays.

### 5. Chain Wizard

Block list becomes 5 groups (accordion, one open at a time). An example chain is loaded on open, so the first thing a judge sees is a result. One **Test** button; protections, import, own attacks and report move under **More**.

### 6. Rules that keep it modular

- No code outside `src/menu/` and `src/views/` adds a header button.
- Every control has a registry entry, a label and a `level`. A test fails if a header button has no entry.
- A test counts visible controls per view in headless Chrome and fails above a budget: first screen 8, any view 15.

## Build order

1. `src/menu/registry.ts` + Menu button + Ctrl+K. Move the existing header buttons in. (about 1 day)
2. `src/views/` with Game / Both / Logs, panel interface, saved choice. (about 1 day)
3. Front door and apps drop-down. (half a day)
4. Chain Wizard groups and More. (half a day)
5. Control-count test and the browser pass. (half a day)

## Enemy time on screen (built)

Enemies left before the eye could read them: a stage that ended fast sent its enemy away at once. Now each enemy stays at least `MIN_SHOW_MS` (1800 ms) after it appears (`src/arena/creatures.ts`). The leave animation starts after that. Slow pace is still the default.

Open: scale the minimum by the speed dial, and add a hover card that keeps the last enemy's name and fault in the lane log.
