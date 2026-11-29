/** Saved choices. Safe when storage is blocked: reads give the default, writes do nothing. */
export type ViewId = 'game' | 'both' | 'logs' | 'focus';
export const VIEW_IDS: readonly ViewId[] = ['game', 'both', 'logs', 'focus'];
export const DEFAULT_VIEW: ViewId = 'both';

export const parseView = (v: string | null | undefined): ViewId => (VIEW_IDS as readonly string[]).includes(v ?? '') ? (v as ViewId) : DEFAULT_VIEW;
/** `#view=logs` in the address bar; anything else is null. */
export const viewFromHash = (hash: string): ViewId | null => {
  const m = /(?:^#|&)view=([a-z]+)/.exec(hash);
  return m && (VIEW_IDS as readonly string[]).includes(m[1]!) ? (m[1] as ViewId) : null;
};

export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void }
const safe = (): Store | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };

export class Prefs {
  constructor(private store: Store | null = safe()) {}
  private get(k: string): string | null { try { return this.store?.getItem(k) ?? null; } catch { return null; } }
  private set(k: string, v: string): void { try { this.store?.setItem(k, v); } catch { /* blocked */ } }
  get view(): ViewId { return parseView(this.get('haunt.view')); }
  set view(v: ViewId) { this.set('haunt.view', v); }
  get advanced(): boolean { return this.get('haunt.advanced') === '1'; }
  set advanced(v: boolean) { this.set('haunt.advanced', v ? '1' : '0'); }
  get panelsHidden(): string[] { return (this.get('haunt.panels') ?? '').split(',').filter((x) => ['rank', 'ledger', 'ticker'].includes(x)); }
  set panelsHidden(v: string[]) { this.set('haunt.panels', v.join(',')); }
}
