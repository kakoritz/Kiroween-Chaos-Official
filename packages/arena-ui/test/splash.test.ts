import { describe, expect, it } from 'vitest';
import { SPLASH_HOOK, splashDecision, splashTarget, typedHook } from '../src/onboarding/splash';

import { MODES, modeById, modeOfAction, modeTarget } from '../src/onboarding/modes';

describe('title splash', () => {
  it('shows by default and waits for a click', () => {
    expect(splashDecision('')).toEqual({ show: true, autoDismissMs: null });
  });
  it('skips with ?splash=0 and for capture params', () => {
    expect(splashDecision('?splash=0').show).toBe(false);
    expect(splashDecision('?present=1').show).toBe(false);
    expect(splashDecision('?inspect=0:pay').show).toBe(false);
    expect(splashDecision('?tour=1').show).toBe(false);
  });
  it('auto-dismisses after 4 s only when a named demo plays', () => {
    expect(splashDecision('?demo=hero')).toEqual({ show: true, autoDismissMs: 4000 });
    expect(splashDecision('?demo=off').autoDismissMs).toBeNull();
  });
  it('types the hook and shows it whole under reduced motion', () => {
    expect(typedHook(0, false)).toBe('');
    expect(typedHook(1e6, false)).toBe(SPLASH_HOOK);
    expect(typedHook(110, false).length).toBe(2);
    expect(typedHook(0, true)).toBe(SPLASH_HOOK);
  });
  it('offers three modes: Showcase, Tournament, Your own agent', () => {
    expect(MODES.map((m) => m.id)).toEqual(['showcase', 'tournament', 'bot']);
    expect(MODES.map((m) => m.label)).toEqual(['Showcase', 'Tournament', 'Your own agent']);
    expect(modeOfAction('chain')?.id).toBe('bot');
    expect(modeTarget(modeById('bot')!)).toBe('./chain.html');
    expect(modeTarget(modeById('tournament')!)).toBeNull();
    expect(splashTarget('chain')).toBe('./chain.html');
    expect(splashTarget('demo')).toBeNull();
    expect(splashTarget('tournament')).toBeNull();
  });
});

describe('mode tile text', () => {
  it('has exactly two short lines on every tile', () => {
    for (const m of MODES) { expect(m.lines).toHaveLength(2); for (const l of m.lines) expect(l.length).toBeLessThanOrEqual(26); }
  });
});
