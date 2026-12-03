// A generic app reads its job file at input stages, so bad data, a missing file and a repeated request have real effects.
import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Provider, type ProviderClock } from '../../core/src/provider';
import { GenericPipeline, isJobFile } from '../src/bot/generic';
import { registerAppFromDir } from '../src/config/register-dir';
import { InputError, LaneHalted, tierById, type OrderData, type TierId } from '../src/pipeline';
import { Sdk, type Host, type Transport } from '../src/sdk';
import { unregisterApp } from '../src/shared/registry';

const COFFEE = resolve(__dirname, 'fixtures/apps/coffee');
afterEach(() => { unregisterApp('coffee'); });

function setup(tier: TierId, read: () => Promise<unknown>) {
  const r = registerAppFromDir(COFFEE);
  if (!r.ok) throw new Error(r.errors.join('\n'));
  const events: string[] = [];
  const posts: string[] = [];
  let now = 0;
  const clock: ProviderClock = { now: () => now, sleep: async () => {} };
  const provider = new Provider({ clock });
  const host: Host = { now: () => now, sleep: async (ms) => { now += ms; }, hook: async () => {}, emit: (m) => { events.push(String((m as { type?: string }).type)); } };
  const transport: Transport = {
    post: async (kind, body, o) => {
      posts.push(kind);
      const res = await provider.handle({ method: 'POST', path: kind === 'charge' ? '/charges' : `/effects/${kind}`, body, headers: o.key ? { 'Idempotency-Key': o.key } : {} });
      return { status: res.status, body: res.body, headers: res.headers };
    },
    lookup: async () => ({ found: false }),
  };
  const t = tierById(tier);
  const sdk = new Sdk({ tier, lane: '1', use: t.use, host, transport, journalPath: join(mkdtempSync(join(tmpdir(), 'haunt-gen-')), 'j.jsonl') });
  const pipeline = new GenericPipeline({
    sdk, tier: t, seed: 's', lane: '1', readOrder: async () => (await read()) as OrderData,
    pollTracking: async () => true, hook: async () => {}, emit: () => {},
  }, r.app);
  return { pipeline, events, posts };
}

const bad = (kind: 'missing' | 'malformed') => async () => { throw new InputError(kind, kind); };

describe('generic app input faults', () => {
  it('accepts a generic job file and rejects other shapes', () => {
    expect(isJobFile({ id: 'ord-0001', title: 'Job 1' })).toBe(true);
    expect(isJobFile({ id: 'ord-0001' })).toBe(false);
    expect(isJobFile(null)).toBe(false);
  });

  for (const kind of ['missing', 'malformed'] as const) {
    it(`${kind} file: rookie halts, retrier fails the job, and neither charges`, async () => {
      const rookie = setup('rookie', bad(kind));
      await expect(rookie.pipeline.run('ord-0001')).rejects.toBeInstanceOf(LaneHalted);
      expect(rookie.posts).not.toContain('charge');
      unregisterApp('coffee');
      const retrier = setup('retrier', bad(kind));
      expect(await retrier.pipeline.run('ord-0001')).toBe('failed');
      expect(retrier.posts).not.toContain('charge');
    });
  }

  it('phoenix parks a missing file and quarantines a malformed one', async () => {
    expect(await setup('phoenix', bad('missing')).pipeline.run('ord-0001')).toBe('parked');
    unregisterApp('coffee');
    expect(await setup('phoenix', bad('malformed')).pipeline.run('ord-0001')).toBe('quarantined');
  });

  it('the same job twice charges twice on a rookie and once on a phoenix', async () => {
    for (const [tier, charges] of [['rookie', 2], ['phoenix', 1]] as const) {
      const s = setup(tier, async () => ({ id: 'ord-0001', title: 'Job 1' }));
      await s.pipeline.run('ord-0001');
      await s.pipeline.run('ord-0001');
      expect(s.posts.filter((k) => k === 'charge')).toHaveLength(charges);
      unregisterApp('coffee');
    }
  });
});

describe('breakers of an app\'s own effect kinds', () => {
  it('an open breaker on a custom kind keeps parked jobs parked until it closes', () => {
    let now = 0;
    const host: Host = { now: () => now, sleep: async () => {}, hook: async () => {}, emit: () => {} };
    const transport: Transport = { post: async () => ({ status: 200, body: {}, headers: {} }), lookup: async () => ({ found: false }) };
    const sdk = new Sdk({ tier: 'rookie', lane: '1', use: ['breaker'], host, transport });
    for (let i = 0; i < 10; i++) sdk.noteFailure('approval');
    expect(sdk.breakersClear(now)).toBe(false);
    now = 10 * 60_000;
    expect(sdk.breakersClear(now)).toBe(true);
  });
});
