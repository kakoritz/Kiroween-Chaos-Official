import { Registry, type Control } from './registry';
import { Prefs, viewFromHash, type ViewId } from './prefs';
import { mountMenu, mountViewSwitch } from './menu';

/** Header items that now live in the Menu. They stay in the page (hidden) so every existing handler keeps working. */
export const LEGACY_IDS = ['app-switch', 'pack-switch', 'chaos-mode', 'tour-open', 'keys-btn', 'patterns-btn', 'monkey-btn', 'legend-btn', 'gear-wrap', 'pace-tag', 'mute'] as const;

export interface MountOpts { hdr: HTMLElement; before: HTMLElement; focusLane(): void }

const click = (id: string): void => { document.getElementById(id)?.click(); };
const segControls = (rootId: string, prefix: string, group: Control['group'], level: Control['level'], word: string): Control[] =>
  Array.from(document.querySelectorAll<HTMLButtonElement>(`#${rootId} .seg-b`)).map((b, i) => ({
    id: `${prefix}${i}`, label: `${word}: ${(b.textContent ?? '').trim()}`, group, level, run: () => b.click(),
  }));

export function mountMenus(o: MountOpts): { registry: Registry; prefs: Prefs; setView(v: ViewId): void } {
  const registry = new Registry();
  const prefs = new Prefs();
  let view: ViewId = viewFromHash(location.hash) ?? prefs.view;
  const body = document.body;
  const host = {
    registry, prefs, view: () => view,
    setView(v: ViewId) {
      view = v; prefs.view = v;
      VIEW_CLASSES.forEach((c) => body.classList.remove(c));
      body.classList.add(`view-${v === 'focus' ? 'both' : v}`);
      sw.paint();
      if (v === 'focus') o.focusLane();
    },
  };
  for (const id of LEGACY_IDS) document.getElementById(id)?.classList.add('hdr-legacy');

  const sw = mountViewSwitch(document.createElement('div'), host);
  o.before.before(sw.el);
  const menu = mountMenu(document.createElement('div'), host);
  o.before.before(menu.btn); o.hdr.appendChild(menu.pop);

  const PANELS = ['rank', 'ledger', 'ticker'] as const;
  const hiddenPanels = new Set<string>(prefs.panelsHidden);
  const paintPanels = (): void => { PANELS.forEach((id) => body.classList.toggle(`hide-${id}`, hiddenPanels.has(id))); prefs.panelsHidden = [...hiddenPanels]; };
  for (const id of PANELS) {
    const h2 = document.querySelector(`#${id} h2`); if (!h2) continue;
    const x = document.createElement('button'); x.type = 'button'; x.className = 'panel-x'; x.textContent = '\u00d7'; x.title = 'Hide this panel (Menu brings it back)'; x.setAttribute('aria-label', `Hide ${h2.textContent}`);
    x.addEventListener('click', () => { hiddenPanels.add(id); paintPanels(); });
    h2.appendChild(x);
  }
  paintPanels();
  const c = (id: string, label: string, group: Control['group'], level: Control['level'], run: () => void, key?: string): void =>
    registry.register({ id, label, group, level, run, ...(key ? { key } : {}) });
  registry.provide(() => segControls('app-switch', 'app-', 'Play', 'basic', 'App'));
  c('tournament', 'Start tournament', 'Play', 'basic', () => click('tour-big'));
  c('chaos-mode', 'Chaos mode', 'Play', 'advanced', () => (document.querySelector('#chaos-mode button') as HTMLElement | null)?.click());
  c('tour', 'Take the tour', 'Watch', 'basic', () => click('tour-open'));
  c('legend', 'What do R J I B Q mean?', 'Watch', 'basic', () => click('legend-btn'));
  c('patterns', 'Patterns and fix specs', 'Watch', 'advanced', () => click('patterns-btn'));
  (['game', 'both', 'logs', 'focus'] as const).forEach((v) => c(`view-${v}`, `View: ${v[0]!.toUpperCase()}${v.slice(1)}`, 'Watch', 'basic', () => host.setView(v), v === 'both' ? 'V cycles' : undefined));
  c('chain', 'Chain Wizard', 'Test', 'basic', () => { location.href = './chain.html'; });
  c('lab', 'Workflow Lab', 'Test', 'advanced', () => { location.href = './workflow-lab.html'; });
  c('live-chaos', 'Live Chaos', 'Test', 'advanced', () => click('monkey-btn'));
  c('report', 'Report', 'Share', 'basic', () => { location.href = './report.html'; });
  c('settings', 'Settings: pace, speed, motion', 'Settings', 'basic', () => click('gear-btn'));
  c('sound', 'Sound on or off', 'Settings', 'basic', () => click('mute'), 'M');
  c('keys', 'Keyboard shortcuts', 'Settings', 'basic', () => click('keys-btn'), '?');
  registry.provide(() => segControls('pack-switch', 'pack-', 'Settings', 'advanced', 'Pack'));
  c('panels', 'Show all panels', 'Watch', 'basic', () => { hiddenPanels.clear(); paintPanels(); });
  c('advanced', 'Show advanced items', 'Settings', 'basic', () => { prefs.advanced = !prefs.advanced; menu.open(false); });

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const t = (e.target as HTMLElement | null)?.tagName ?? '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t)) return;
    if (e.key.toLowerCase() === 'v') host.setView(NEXT[view]);
  });
  window.addEventListener('hashchange', () => { const v = viewFromHash(location.hash); if (v) host.setView(v); });
  host.setView(view);
  return { registry, prefs, setView: host.setView };
}

const VIEW_CLASSES = ['view-game', 'view-both', 'view-logs'];
const NEXT: Record<ViewId, ViewId> = { game: 'both', both: 'logs', logs: 'game', focus: 'both' };
