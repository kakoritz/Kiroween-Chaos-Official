/** Title splash (ON-U1): logo, tagline, typed hook, one Start button that opens the three modes. Pure decisions here, DOM in `Splash`. */

import { renderModes } from './modes';

export const SPLASH_HOOK = 'Charged. Charged again.';
export const SPLASH_TAGLINE = 'Chaos engineering for AI agents.';
export const SPLASH_PROBLEM = 'Bots and AI agents crash halfway, then repeat the work: double charges, duplicate emails.';
export const SPLASH_AUTO_MS = 4000;
const TYPE_MS_PER_CHAR = 55;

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
  const n = Math.max(0, Math.min(text.length, Math.floor(elapsedMs / TYPE_MS_PER_CHAR)));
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

export class Splash {
  private el: HTMLElement;
  private hookEl: HTMLElement;
  private timers: number[] = [];
  private done = false;
  private onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    const modes = this.el.querySelector('#splash-modes') as HTMLElement;
    if (!modes.classList.contains('hidden')) { modes.classList.add('hidden'); (this.el.querySelector('#splash-start') as HTMLElement).setAttribute('aria-expanded', 'false'); return; }
    this.dismiss();
  };

  constructor(parent: HTMLElement, private h: SplashHandlers, private opts: { reduced: boolean; autoDismissMs: number | null }) {
    this.el = document.createElement('section');
    this.el.className = 'splash';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-label', 'Kiroween Chaos title');
    this.el.innerHTML = `
      <div class="splash__box">
        <h1 class="splash__logo">KIROWEEN CHAOS</h1>
        <p class="splash__tag">${SPLASH_TAGLINE}</p>
        <p class="splash__hook" aria-label="${SPLASH_HOOK}"><span id="splash-hook"></span><span class="splash__caret" aria-hidden="true"></span></p>
        <p class="splash__problem">${SPLASH_PROBLEM}</p>
        <button type="button" class="btn splash__btn splash__btn--hero" id="splash-start" aria-haspopup="true" aria-expanded="false">Start</button>
        <div class="splash__modes hidden" id="splash-modes"></div>
      </div>`;
    parent.appendChild(this.el);
    this.hookEl = this.el.querySelector('#splash-hook') as HTMLElement;
    const start = this.el.querySelector('#splash-start') as HTMLButtonElement;
    const modes = this.el.querySelector('#splash-modes') as HTMLElement;
    renderModes(modes, (m) => { this.h.onAction(m.action); this.dismiss(); });
    start.addEventListener('click', () => {
      const open = modes.classList.toggle('hidden') === false;
      start.setAttribute('aria-expanded', String(open));
      if (open) (modes.querySelector('button') as HTMLElement).focus();
    });
    window.addEventListener('keydown', this.onKey);
    this.typeIn();
    if (opts.autoDismissMs !== null) this.timers.push(window.setTimeout(() => this.dismiss(), opts.autoDismissMs));
    (this.el.querySelector('#splash-start') as HTMLElement).focus();
  }

  private typeIn() {
    const t0 = performance.now();
    this.hookEl.textContent = typedHook(0, this.opts.reduced);
    if (this.opts.reduced) return;
    const tick = () => {
      if (this.done) return;
      const text = typedHook(performance.now() - t0, false);
      this.hookEl.textContent = text;
      if (text.length < SPLASH_HOOK.length) this.timers.push(window.setTimeout(tick, TYPE_MS_PER_CHAR));
    };
    tick();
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
