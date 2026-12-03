/** The three ways to play (ux-overhaul): one popup on the door and from the nav rail. */
export type ModeId = 'showcase' | 'tournament' | 'bot';
export type ModeAction = 'demo' | 'tournament' | 'chain';

export interface Mode { id: ModeId; label: string; lines: readonly [string, string]; action: ModeAction }

export const MODES: readonly Mode[] = [
  { id: 'showcase', label: 'Showcase', lines: ['Watch the guided story', 'about 60 seconds'], action: 'demo' },
  { id: 'tournament', label: 'Tournament', lines: ['Five agents race', 'the worst drops out'], action: 'tournament' },
  { id: 'bot', label: 'Your own agent', lines: ['Attack your own agent', 'and get a grade'], action: 'chain' },
];

export const modeById = (id: string | null | undefined): Mode | undefined => MODES.find((m) => m.id === id);
export const modeOfAction = (a: string): Mode | undefined => MODES.find((m) => m.action === a);

/** Where a mode that leaves the arena goes. */
export const modeTarget = (m: Mode): string | null => (m.action === 'chain' ? './chain.html' : null);

export function renderModes(parent: HTMLElement, onPick: (m: Mode) => void): HTMLElement {
  const el = document.createElement('div');
  el.className = 'modes'; el.setAttribute('role', 'menu'); el.setAttribute('aria-label', 'Choose a mode');
  el.innerHTML = MODES.map((m) => `<button type="button" class="modes__b" role="menuitem" data-mode="${m.id}"><strong>${m.label}</strong><span class="l">${m.lines[0]}</span><span class="l">${m.lines[1]}</span></button>`).join('');
  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-mode]');
    const m = modeById(b?.dataset.mode);
    if (m) onPick(m);
  });
  parent.appendChild(el);
  return el;
}

/** The popup the nav rail opens to switch mode at any time. */
export class ModePopup {
  private el: HTMLElement;
  constructor(parent: HTMLElement, private onPick: (m: Mode) => void) {
    this.el = document.createElement('div');
    this.el.className = 'modes-pop hidden';
    this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-label', 'Mode');
    this.el.innerHTML = '<h2>Choose a mode</h2>';
    renderModes(this.el, (m) => { this.close(); this.onPick(m); });
    parent.appendChild(this.el);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); });
    document.addEventListener('mousedown', (e) => { if (this.isOpen && !this.el.contains(e.target as Node) && !(e.target as HTMLElement).closest('#menu-pop, #menu-btn')) this.close(); });
  }
  get isOpen(): boolean { return !this.el.classList.contains('hidden'); }
  toggle(): void { this.el.classList.toggle('hidden'); (this.el.querySelector('button') as HTMLElement | null)?.focus(); }
  close(): void { this.el.classList.add('hidden'); }
}
