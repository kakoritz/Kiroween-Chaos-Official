/** The one list of controls (views-and-menu R1). Menu, Ctrl+K search and the shortcut card all read this. */
export type Group = 'Play' | 'Watch' | 'Test' | 'Share' | 'Settings';
export const GROUPS: readonly Group[] = ['Play', 'Watch', 'Test', 'Share', 'Settings'];
export type Level = 'basic' | 'advanced';

export interface Control { id: string; label: string; group: Group; level: Level; key?: string; run(): void }

export class Registry {
  private items = new Map<string, Control>();
  private providers: Array<() => Control[]> = [];

  register(c: Control): void {
    if (this.items.has(c.id)) throw new Error(`duplicate control id: ${c.id}`);
    this.items.set(c.id, c);
  }
  /** Controls that exist only at run time (the app and pack lists). Called on every read. */
  provide(fn: () => Control[]): void { this.providers.push(fn); }

  all(): Control[] { return [...this.items.values(), ...this.providers.flatMap((p) => p())]; }
  visible(advanced: boolean): Control[] { return this.all().filter((c) => advanced || c.level === 'basic'); }
  byGroup(advanced: boolean): Array<{ group: Group; items: Control[] }> {
    const v = this.visible(advanced);
    return GROUPS.map((group) => ({ group, items: v.filter((c) => c.group === group) })).filter((g) => g.items.length > 0);
  }
  get(id: string): Control | undefined { return this.all().find((c) => c.id === id); }

  /** Label hits that start a word rank first, then other label hits, then group hits. */
  search(q: string, advanced: boolean): Control[] {
    const t = q.trim().toLowerCase();
    if (!t) return this.visible(advanced);
    const score = (c: Control): number => {
      const l = c.label.toLowerCase();
      if (l.startsWith(t)) return 0;
      if (l.split(/\s+/).some((w) => w.startsWith(t))) return 1;
      if (l.includes(t)) return 2;
      if (c.group.toLowerCase().includes(t)) return 3;
      return 9;
    };
    return this.visible(advanced).map((c) => [c, score(c)] as const).filter(([, n]) => n < 9).sort((a, b) => a[1] - b[1]).map(([c]) => c);
  }
}
