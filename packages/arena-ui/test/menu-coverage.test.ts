import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const main = readFileSync(new URL('../app/main.ts', import.meta.url), 'utf8');
const mount = readFileSync(new URL('../src/menu/mount.ts', import.meta.url), 'utf8');

describe('every header control is reachable from the Menu', () => {
  const header = main.slice(main.indexOf('<header class="hdr">'), main.indexOf('</header>'));
  const ids = [...header.matchAll(/<(?:button|div|span)[^>]*\bid="([^"]+)"/g)].map((m) => m[1]!);
  const buttons = [...header.matchAll(/<button[^>]*\bid="([^"]+)"/g)].map((m) => m[1]!);
  const legacy = /LEGACY_IDS = \[([^\]]*)\]/.exec(mount)![1]!.match(/'([^']+)'/g)!.map((x) => x.slice(1, -1));
  const SHOWN = new Set(['gear-btn', 'menu-btn', 'demo-open', 'demo-stop', 'next-btn', 'demo-pill', 'badge', 'wave', 'round-ind', 'total', 'dial']);
  it('each header button is shown on purpose or moved to the Menu', () => {
    const missing = buttons.filter((id) => !SHOWN.has(id) && !legacy.includes(id));
    expect(missing).toEqual([]);
  });
  it('each moved item has a registry entry that drives it', () => {
    const driven = new Set([...mount.matchAll(/click\('([^']+)'\)/g)].map((m) => m[1]!));
    for (const m of mount.matchAll(/segControls\('([^']+)'/g)) driven.add(m[1]!);
    driven.add('chaos-mode'); driven.add('gear-wrap');
    const inside = new Map([['gear-wrap', 'gear-btn']]);
    for (const id of legacy) {
      if (['pace-tag', 'demo-pill', 'badge', 'total'].includes(id)) continue;
      expect(driven.has(id) || driven.has(inside.get(id) ?? ''), id).toBe(true);
    }
  });
});
