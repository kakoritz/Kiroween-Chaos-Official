/** Saved choices. Safe when storage is blocked: reads give the default, writes do nothing. */
export type ViewId = 'game' | 'both' | 'logs' | 'focus';
export const VIEW_IDS: readonly ViewId[] = ['game', 'both', 'logs', 'focus'];
export type LogsView = 'off' | 'ticker' | 'ledger' | 'rank';
export const LOGS_VIEWS: readonly LogsView[] = ['off', 'ticker', 'ledger', 'rank'];
export const nextLogs = (v: LogsView): LogsView => LOGS_VIEWS[(LOGS_VIEWS.indexOf(v) + 1) % LOGS_VIEWS.length]!;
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
  get mode(): string | null { return this.get('haunt.mode'); }
  set mode(v: string | null) { if (v) this.set('haunt.mode', v); }
  /** The arena section: on unless switched off. */
  get arena(): boolean { return this.get('haunt.arena') !== '0'; }
  set arena(v: boolean) { this.set('haunt.arena', v ? '1' : '0'); }
  /** The Logs section shows one panel at a time: off, ticker, ledger or rank. */
  get logs(): LogsView { const v = this.get('haunt.logs'); return (LOGS_VIEWS as readonly string[]).includes(v ?? '') ? (v as LogsView) : 'ticker'; }
  set logs(v: LogsView) { this.set('haunt.logs', v); }
  get panelsHidden(): string[] { return (this.get('haunt.panels') ?? '').split(',').filter((x) => ['rank', 'ledger', 'ticker'].includes(x)); }
  set panelsHidden(v: string[]) { this.set('haunt.panels', v.join(',')); }
}
