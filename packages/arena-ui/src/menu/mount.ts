import { Registry, type Control } from './registry';
import { Prefs, type LogsView } from './prefs';
import { mountMenu } from './menu';
import { mountLogDock } from './logdock';
import { MODES, ModePopup, modeById, modeOfAction, modeTarget, type Mode } from '../onboarding/modes';

/** Header items that now live in the rail, Settings or the Ctrl+K search. They stay in the page (hidden) so every existing handler keeps working. */
export const LEGACY_IDS = ['app-switch', 'pack-switch', 'chaos-mode', 'tour-open', 'keys-btn', 'patterns-btn', 'monkey-btn', 'legend-btn', 'gear-wrap', 'pace-tag', 'mute', 'demo-pill', 'badge', 'total'] as const;

export interface MountOpts { hdr: HTMLElement; stage: HTMLElement }

const click = (id: string): void => { document.getElementById(id)?.click(); };
const segControls = (rootId: string, prefix: string, group: Control['group'], level: Control['level'], word: string): Control[] =>
  Array.from(document.querySelectorAll<HTMLButtonElement>(`#${rootId} .seg-b`)).map((b, i) => ({
    id: `${prefix}${i}`, label: `${word}: ${(b.textContent ?? '').trim()}`, group, level, run: () => b.click(),
  }));

export function mountMenus(o: MountOpts): { registry: Registry; prefs: Prefs } {
  const registry = new Registry();
  const prefs = new Prefs();
  for (const id of LEGACY_IDS) document.getElementById(id)?.classList.add('hdr-legacy');

  const label = document.createElement('span');
  label.id = 'mode-label'; label.className = 'mode-label';
  o.hdr.querySelector('.spacer')?.before(label);
  const paintLabel = (): void => { label.textContent = modeById(prefs.mode)?.label ?? ''; label.classList.toggle('hidden', !label.textContent); };

  /** Choosing a mode: remember it, label it, and start it. The door and the rail both end here. */
  const pickMode = (m: Mode, fromRail: boolean): void => {
    prefs.mode = m.id; paintLabel(); paint();
    const t = modeTarget(m);
    if (t) { location.href = t; return; }
    window.dispatchEvent(new CustomEvent('haunt:splash', { detail: { action: m.action, rail: fromRail } }));
  };
  const menu = mountMenu(document.createElement('div'), { registry, prefs, setView() {}, view: () => 'both' } as never);
  o.hdr.append(menu.btn, menu.pop);
  const popup = new ModePopup(o.stage, (m) => pickMode(m, true));
  const dock = mountLogDock(o.stage, prefs, () => paint());
  /** Sections on or off: body classes drive the CSS. */
  function paint(): void {
    const body = document.body;
    body.classList.toggle('arena-off', !prefs.arena);
    body.classList.toggle('logs-on', prefs.logs !== 'off');
    (['ticker', 'ledger', 'rank'] as const).forEach((w) => body.classList.toggle(`logs-${w}`, prefs.logs === w));
    dock.paint(); paintLabel();
  }
  const lastTab = (): LogsView => 'ticker';
  registry.provide(() => [
    { id: 'sec-arena', label: prefs.arena ? '\u2713 Arena shown' : 'Arena hidden', group: 'Watch', level: 'basic', run: () => { prefs.arena = !prefs.arena; if (!prefs.arena && prefs.logs === 'off') prefs.logs = lastTab(); paint(); } },
    { id: 'sec-logs', label: prefs.logs !== 'off' ? '\u2713 Logs shown' : 'Logs hidden', group: 'Watch', level: 'basic', run: () => { prefs.logs = prefs.logs === 'off' ? lastTab() : 'off'; if (prefs.logs === 'off' && !prefs.arena) prefs.arena = true; paint(); } },
  ]);

  const c = (id: string, text: string, group: Control['group'], level: Control['level'], run: () => void, key?: string): void =>
    registry.register({ id, label: text, group, level, run, ...(key ? { key } : {}) });
  c('mode', 'Choose a mode', 'Play', 'basic', () => popup.toggle());
  MODES.forEach((m) => c(`mode-${m.id}`, `Mode: ${m.label}`, 'Play', 'basic', () => pickMode(m, true)));
  registry.provide(() => segControls('app-switch', 'app-', 'Play', 'basic', 'App'));
  c('chaos-mode', 'Chaos mode', 'Play', 'advanced', () => (document.querySelector('#chaos-mode button') as HTMLElement | null)?.click());
  c('tour', 'Take the tour', 'Watch', 'basic', () => click('tour-open'));
  c('legend', 'What do the gear symbols mean?', 'Watch', 'basic', () => click('legend-btn'));
  c('patterns', 'Patterns and casebook', 'Watch', 'basic', () => click('patterns-btn'));
  (['ticker', 'ledger', 'rank'] as LogsView[]).forEach((v) => c(`logs-${v}`, `Logs tab: ${v === 'rank' ? 'ranks' : v}`, 'Watch', 'basic', () => { prefs.logs = v; paint(); }));
  c('captions', 'Captions on or off', 'Settings', 'basic', () => (document.querySelector('.cap-cc') as HTMLElement | null)?.click());
  c('ramp', 'Auto-ramp the intensity', 'Settings', 'advanced', () => (document.querySelector('.dial-ramp') as HTMLElement | null)?.click());
  c('chain', 'Test your own agent (Chain Wizard)', 'Test', 'basic', () => { location.href = './chain.html'; });
  c('lab', 'Workflow Lab', 'Test', 'advanced', () => { location.href = './workflow-lab.html'; });
  c('live-chaos', 'Live Chaos', 'Test', 'advanced', () => click('monkey-btn'));
  c('report', 'Report', 'Share', 'basic', () => { location.href = './report.html'; });
  c('settings', 'Settings: pace, speed, motion', 'Settings', 'basic', () => click('gear-btn'));
  c('sound', 'Sound on or off', 'Settings', 'basic', () => click('mute'), 'M');
  c('keys', 'Keyboard shortcuts', 'Settings', 'basic', () => click('keys-btn'), '?');
  registry.provide(() => segControls('pack-switch', 'pack-', 'Settings', 'advanced', 'Pack'));
  c('advanced', 'Show advanced items', 'Settings', 'basic', () => { prefs.advanced = !prefs.advanced; menu.open(false); });

  // The door fires `haunt:splash` with the chosen action: remember that mode and label it.
  window.addEventListener('haunt:splash', (e) => {
    const d = (e as CustomEvent).detail as { action?: string; rail?: boolean } | undefined;
    if (d?.rail) return;
    const m = d?.action ? modeOfAction(d.action) : undefined;
    if (m) { prefs.mode = m.id; paintLabel(); paint(); }
  });
  paint();
  return { registry, prefs };
}
