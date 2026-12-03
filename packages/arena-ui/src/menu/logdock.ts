import { LOGS_VIEWS, Prefs, type LogsView } from './prefs';

const LABEL: Record<Exclude<LogsView, 'off'>, string> = { ticker: 'Ticker', ledger: 'Ledger', rank: 'Ranks' };

/** The log window at the bottom: pick one tab (Ticker, Ledger, Ranks), or close it. The Menu turns it back on. */
export function mountLogDock(stage: HTMLElement, prefs: Prefs, onChange: () => void): { paint(): void } {
  const el = document.createElement('div');
  el.id = 'logdock'; el.className = 'logdock'; el.setAttribute('role', 'tablist'); el.setAttribute('aria-label', 'Logs');
  const tabs = (LOGS_VIEWS.filter((v) => v !== 'off') as Array<Exclude<LogsView, 'off'>>);
  el.innerHTML = tabs.map((v) => `<button type="button" class="logdock__t" role="tab" data-tab="${v}" aria-selected="false">${LABEL[v]}</button>`).join('') + '<button type="button" class="logdock__x" aria-label="Hide logs" title="Hide logs (Menu brings them back)">×</button>';
  stage.appendChild(el);
  el.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-tab],.logdock__x');
    if (!t) return;
    prefs.logs = t.dataset.tab ? (t.dataset.tab as LogsView) : 'off';
    onChange();
  });
  const paint = (): void => {
    el.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === prefs.logs)));
  };
  paint();
  return { paint };
}
