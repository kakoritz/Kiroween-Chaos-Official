/** Title splash (ON-U1): logo, tagline, typed hook, one Start button that opens the three modes. Pure decisions here, DOM in `Splash`. */

import { MODES, modeById } from './modes';
import { Prefs } from '../menu/prefs';

export const SPLASH_HOOK = 'Charged. Charged again.';
export const SPLASH_TAGLINE = 'Chaos engineering for AI agents.';
export const SPLASH_PROBLEM = 'Crash your bots before someone else does.';
export const SPLASH_AUTO_MS = 4000;

export type SplashAction = 'demo' | 'tournament' | 'campaign' | 'tour' | 'lab' | 'chain';
export interface SplashDecision {
  show: boolean;
  /** Dismiss on its own after this many ms (a named demo plays under the splash), or null to wait for a click. */
  autoDismissMs: number | null;
}

/** `?splash=0` skips. Capture and deep-link params (present, inspect, perfsink, tour, freeze) skip too. A named demo auto-dismisses. */
export function splashDecision(search: string): SplashDecision {
  const q = new URLSearchParams(search);
  const flag = (q.get('splash') ?? '').toLowerCase();
  if (flag === '0' || flag === 'off' || flag === 'false') return { show: false, autoDismissMs: null };
  for (const k of ['present', 'inspect', 'perfsink', 'tour', 'freeze']) {
    if (q.has(k) && q.get(k) !== '0') return { show: false, autoDismissMs: null };
  }
  const demo = (q.get('demo') ?? '').toLowerCase();
  const named = demo !== '' && !['off', 'none', '0'].includes(demo);
  return { show: true, autoDismissMs: named ? SPLASH_AUTO_MS : null };
}

/** The typed hook after `elapsedMs`; reduced motion shows the whole line at once. */
export function typedHook(elapsedMs: number, reduced: boolean, text: string = SPLASH_HOOK): string {
  if (reduced) return text;
  const n = Math.max(0, Math.min(text.length, Math.floor(elapsedMs / 55)));
  return text.slice(0, n);
}

/** Where an action goes. `demo`, `tournament` and `tour` stay in the arena; the others are links. */
export function splashTarget(action: SplashAction): string | null {
  if (action === 'lab') return './workflow-lab.html';
  if (action === 'chain') return './chain.html';
  return null;
}

export interface SplashHandlers {
  onAction: (action: SplashAction) => void;
  onDismiss: () => void;
}

const MODE_ICON: Record<string, string> = { showcase: '\u25B6', tournament: '\u2694', bot: '\u2699' };

/** Title screen, game style: logo, three mode tiles with one selected, then Start. One menu, not two. */
export class Splash {
  private el: HTMLElement;
  private timers: number[] = [];
  private done = false;
  private sel = 0;
  private onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { this.dismiss(); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); this.select(this.sel + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); this.select(this.sel - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); this.start(); }
  };

  constructor(parent: HTMLElement, private h: SplashHandlers, opts: { reduced: boolean; autoDismissMs: number | null }) {
    this.el = document.createElement('section');
    this.el.className = 'splash';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-label', 'Kiroween Chaos title');
    const saved = modeById(new Prefs().mode)?.id;
    this.sel = Math.max(0, MODES.findIndex((m) => m.id === saved));
    this.el.innerHTML = `
      <div class="splash__box">
        <p class="splash__tag">${SPLASH_TAGLINE}</p>
        <h1 class="splash__logo"><span>KIROWEEN</span><span>CHAOS</span></h1>
        <p class="splash__problem">${SPLASH_PROBLEM}</p>
        <div class="splash__tiles" role="radiogroup" aria-label="Choose a mode">${MODES.map((m) =>
          `<button type="button" class="tile" role="radio" data-mode="${m.id}" aria-checked="false"><span class="tile__i" aria-hidden="true">${MODE_ICON[m.id] ?? ''}</span><strong>${m.label}</strong><span class="tile__l"><span>${m.lines[0]}</span><span>${m.lines[1]}</span></span></button>`).join('')}</div>
        <button type="button" class="splash__start" id="splash-start">\u25B6 START</button>
        <p class="splash__keys" aria-hidden="true">\u2190 \u2192 choose &nbsp;&middot;&nbsp; ENTER start</p>
      </div>`;
    parent.appendChild(this.el);
    this.el.querySelectorAll<HTMLElement>('.tile').forEach((t, i) => {
      t.addEventListener('click', () => this.select(i));
      t.addEventListener('dblclick', () => this.start());
    });
    this.el.querySelector('#splash-start')!.addEventListener('click', () => this.start());
    this.select(this.sel);
    window.addEventListener('keydown', this.onKey);
    if (opts.autoDismissMs !== null) this.timers.push(window.setTimeout(() => this.dismiss(), opts.autoDismissMs));
    (this.el.querySelector('#splash-start') as HTMLElement).focus();
  }

  private select(i: number): void {
    this.sel = (i + MODES.length) % MODES.length;
    this.el.querySelectorAll<HTMLElement>('.tile').forEach((t, k) => {
      t.setAttribute('aria-checked', String(k === this.sel));
      t.classList.toggle('tile--on', k === this.sel);
    });
  }

  private start(): void {
    const m = MODES[this.sel]!;
    new Prefs().mode = m.id;
    this.h.onAction(m.action);
    this.dismiss();
  }

  dismiss() {
    if (this.done) return;
    this.done = true;
    for (const t of this.timers) window.clearTimeout(t);
    window.removeEventListener('keydown', this.onKey);
    this.el.remove();
    this.h.onDismiss();
  }
}
