import { describe, expect, it } from 'vitest';
import { Registry } from '../src/menu/registry';
import { Prefs, parseView, viewFromHash } from '../src/menu/prefs';

const mk = (r: Registry) => {
  r.register({ id: 'a', label: 'Patterns and fix specs', group: 'Watch', level: 'advanced', run() {} });
  r.register({ id: 'b', label: 'Take the tour', group: 'Watch', level: 'basic', run() {} });
  r.register({ id: 'c', label: 'Sound on or off', group: 'Settings', level: 'basic', run() {} });
};

describe('menu registry', () => {
  it('throws on a duplicate id', () => {
    const r = new Registry(); mk(r);
    expect(() => r.register({ id: 'a', label: 'x', group: 'Play', level: 'basic', run() {} })).toThrow(/duplicate/);
  });
  it('hides advanced items until asked and keeps group order', () => {
    const r = new Registry(); mk(r);
    expect(r.byGroup(false).map((g) => g.group)).toEqual(['Watch', 'Settings']);
    expect(r.byGroup(false)[0]!.items.map((c) => c.id)).toEqual(['b']);
    expect(r.byGroup(true)[0]!.items.map((c) => c.id)).toEqual(['a', 'b']);
  });
  it('searches: label start first, then word start, then substring', () => {
    const r = new Registry(); mk(r);
    expect(r.search('pat', true)[0]!.id).toBe('a');
    expect(r.search('pat', false)).toEqual([]);
    expect(r.search('tour', false)[0]!.id).toBe('b');
    expect(r.search('', false)).toHaveLength(2);
  });
  it('reads run-time providers on every call', () => {
    const r = new Registry(); let n = 1;
    r.provide(() => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, label: `App ${i}`, group: 'Play' as const, level: 'basic' as const, run() {} })));
    expect(r.all()).toHaveLength(1); n = 3; expect(r.all()).toHaveLength(3);
  });
});

describe('prefs and views', () => {
  it('defaults and parses views', () => {
    expect(parseView('logs')).toBe('logs'); expect(parseView('nope')).toBe('both'); expect(parseView(null)).toBe('both');
    expect(viewFromHash('#view=logs')).toBe('logs'); expect(viewFromHash('#view=bad')).toBeNull(); expect(viewFromHash('')).toBeNull();
  });
  it('saves choices and survives blocked storage', () => {
    const m = new Map<string, string>();
    const p = new Prefs({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) });
    p.view = 'logs'; p.advanced = true;
    expect(p.view).toBe('logs'); expect(p.advanced).toBe(true);
    const bad = new Prefs({ getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } });
    expect(bad.view).toBe('both'); expect(() => { bad.view = 'game'; }).not.toThrow(); expect(bad.advanced).toBe(false);
    expect(new Prefs(null).view).toBe('both');
  });
});

describe('hidden panels pref', () => {
  it('keeps only known panel ids', () => {
    const m = new Map<string, string>();
    const p = new Prefs({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) });
    p.panelsHidden = ['rank', 'bogus', 'ticker'];
    expect(p.panelsHidden).toEqual(['rank', 'ticker']);
    p.panelsHidden = [];
    expect(p.panelsHidden).toEqual([]);
  });
});
