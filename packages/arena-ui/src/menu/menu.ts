import { Registry, type Control } from './registry';
import { Prefs, VIEW_IDS, type ViewId } from './prefs';

export interface MenuHost { registry: Registry; prefs: Prefs; setView(v: ViewId): void; view(): ViewId }

const VIEW_LABEL: Record<ViewId, string> = { game: 'Game', both: 'Both', logs: 'Logs', focus: 'Focus' };

/** The header view switch: Game | Both | Logs. Focus lives in the Menu. */
export function mountViewSwitch(parent: HTMLElement, host: MenuHost): { paint(): void; el: HTMLElement } {
  const el = document.createElement('div');
  el.className = 'seg vsw'; el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', 'View');
  el.innerHTML = (['game', 'both', 'logs'] as const).map((v) => `<button type="button" class="seg-b" role="radio" data-view="${v}" aria-checked="false" title="Show ${VIEW_LABEL[v]} view (V cycles)">${VIEW_LABEL[v]}</button>`).join('');
  parent.appendChild(el);
  el.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-view]'); if (b) host.setView(b.dataset.view as ViewId); });
  const paint = (): void => el.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.view === host.view())));
  paint();
  return { paint, el };
}

/** The Menu button, its grouped list and the Ctrl+K search. */
export function mountMenu(parent: HTMLElement, host: MenuHost): { open(focusSearch?: boolean): void; close(): void; btn: HTMLElement; pop: HTMLElement } {
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'menu-btn'; btn.className = 'btn'; btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false');
  btn.title = 'Menu (Ctrl+K to search)'; btn.setAttribute('aria-label', 'Menu'); btn.textContent = '\u2630';
  const pop = document.createElement('div');
  pop.id = 'menu-pop'; pop.className = 'menu-pop hidden'; pop.setAttribute('role', 'menu'); pop.setAttribute('aria-label', 'Menu');
  pop.innerHTML = '<input type="search" class="menu-q" placeholder="Search (Ctrl+K)" aria-label="Search controls"><div class="menu-list"></div>';
  parent.append(btn, pop);
  const q = pop.querySelector<HTMLInputElement>('.menu-q')!;
  const list = pop.querySelector<HTMLElement>('.menu-list')!;
  let isOpen = false;

  const row = (c: Control): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'menu-item'; b.setAttribute('role', 'menuitem'); b.dataset.id = c.id;
    b.innerHTML = `<span>${c.label.replace(/</g, '&lt;')}</span>${c.key ? `<kbd>${c.key}</kbd>` : ''}`;
    b.addEventListener('click', () => { close(); window.setTimeout(() => c.run(), 0); });
    return b;
  };
  const paint = (): void => {
    list.textContent = '';
    const adv = host.prefs.advanced;
    if (q.value.trim()) host.registry.search(q.value, adv).forEach((c) => list.appendChild(row(c)));
    else for (const g of host.registry.byGroup(adv)) {
      const h = document.createElement('div'); h.className = 'menu-g'; h.textContent = g.group; list.appendChild(h);
      g.items.forEach((c) => list.appendChild(row(c)));
    }
    if (!list.children.length) list.innerHTML = '<div class="menu-g">Nothing found</div>';
  };
  const items = (): HTMLButtonElement[] => Array.from(list.querySelectorAll<HTMLButtonElement>('.menu-item'));
  function open(focusSearch = false): void {
    isOpen = true; q.value = ''; paint(); pop.classList.remove('hidden'); btn.setAttribute('aria-expanded', 'true');
    (focusSearch ? q : (items()[0] ?? q)).focus();
  }
  function close(): void { if (!isOpen) return; isOpen = false; pop.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
  btn.addEventListener('click', () => (isOpen ? close() : open(false)));
  q.addEventListener('input', paint);
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    const it = items(); const i = it.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); (it[i + 1] ?? it[0])?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (i <= 0 ? q : it[i - 1])?.focus(); }
    else if (e.key === 'Enter' && document.activeElement === q) { e.preventDefault(); it[0]?.click(); }
  });
  document.addEventListener('mousedown', (e) => { if (isOpen && !pop.contains(e.target as Node) && e.target !== btn) { isOpen = false; pop.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); } });
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(true); }
  });
  return { open, close, btn, pop };
}

export { VIEW_IDS };
