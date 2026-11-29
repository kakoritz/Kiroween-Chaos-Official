import { Prefs, nextLogs, type LogsView } from './prefs';
import { ModePopup, modeById, modeOfAction, type Mode } from '../onboarding/modes';

export interface RailHost { stage: HTMLElement; prefs: Prefs; openSearch(): void; click(id: string): void; pickMode(m: Mode): void }

const LOGS_LABEL: Record<LogsView, string> = { off: 'Logs', ticker: 'Logs: Ticker', ledger: 'Logs: Ledger', rank: 'Logs: Ranks' };

/** The nav rail (ux-overhaul): sections you switch on and off, plus Mode, Settings and Search. */
export function mountRail(host: RailHost): { paint(): void; setMode(m: Mode): void } {
  const { prefs, stage } = host;
  const body = document.body;
  const el = document.createElement('nav');
  el.id = 'rail'; el.className = 'rail'; el.setAttribute('aria-label', 'Sections');
  const items: Array<{ id: string; icon: string; label: () => string; on?: () => boolean; run(): void }> = [
    { id: 'arena', icon: '▦', label: () => 'Arena', on: () => prefs.arena, run: () => { prefs.arena = !prefs.arena; if (!prefs.arena && prefs.logs === 'off') prefs.logs = 'ticker'; paint(); } },
    { id: 'logs', icon: '☰', label: () => LOGS_LABEL[prefs.logs], on: () => prefs.logs !== 'off', run: () => { prefs.logs = nextLogs(prefs.logs); if (prefs.logs === 'off' && !prefs.arena) prefs.arena = true; paint(); } },
    { id: 'patterns', icon: '✎', label: () => 'Patterns and casebook', run: () => host.click('patterns-btn') },
    { id: 'mode', icon: '◈', label: () => `Mode: ${modeById(prefs.mode)?.label ?? 'choose'}`, run: () => popup.toggle() },
    { id: 'settings', icon: '⚙', label: () => 'Settings', run: () => host.click('gear-btn') },
    { id: 'search', icon: '⌕', label: () => 'Search (Ctrl+K)', run: () => host.openSearch() },
  ];
  el.innerHTML = items.map((i) => `<button type="button" class="rail__b" data-id="${i.id}" title=""><span class="rail__i" aria-hidden="true">${i.icon}</span><span class="rail__t"></span></button>`).join('');
  stage.appendChild(el);
  const popup = new ModePopup(stage, (m) => host.pickMode(m));
  function paint(): void {
    for (const i of items) {
      const b = el.querySelector<HTMLElement>(`[data-id="${i.id}"]`)!;
      const text = i.label();
      b.querySelector('.rail__t')!.textContent = text; b.title = text; b.setAttribute('aria-label', text);
      if (i.on) { const on = i.on(); b.setAttribute('aria-pressed', String(on)); b.classList.toggle('rail__b--on', on); }
    }
    body.classList.toggle('arena-off', !prefs.arena);
    body.classList.toggle('logs-on', prefs.logs !== 'off');
    (['ticker', 'ledger', 'rank'] as const).forEach((w) => body.classList.toggle(`logs-${w}`, prefs.logs === w));
  }
  el.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-id]'); items.find((i) => i.id === b?.dataset.id)?.run(); });
  paint();
  return { paint, setMode: (m) => { prefs.mode = m.id; paint(); } };
}

export { modeOfAction };
