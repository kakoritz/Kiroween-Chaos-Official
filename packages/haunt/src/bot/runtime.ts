// Bot runtime: turns a bot definition into a real child process that speaks the runner protocol.
// Spec: .kiro/specs/engine/runtime.md sections 1, 2, 5, 19, 20, 28, 29, 32.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { ChaosHost } from '../chaos';
import { InputError, LaneHalted, Pipeline, STAGES, tierById, type OrderData, type PipelineDeps, type PipelineResult, type TierDef } from '../pipeline';
import { PARTS, ParkSignal, Sdk, WrongOrder, parsePolicy, backoffRule, type Policy, type DecisionQuestion, type DecisionSource, type Part, type Transport } from '../sdk';
import { DECISION_CHOICES, type DecisionChoice } from '../shared/catalog';

export interface BotDef {
  tier: TierDef['id'];
  use: readonly Part[];
  /** What the bot does with a wrong order when nobody answers in time. Defaults to the tier policy. */
  onWrongOrder?: DecisionChoice;
  /** Another app's pipeline (the Stream app). Absent: the eleven-stage orders pipeline. */
  pipeline?: (deps: PipelineDeps) => { run(id: string): Promise<PipelineResult> };
  /** Shape check for that pipeline's input file. Absent: an Orders order. */
  isInput?: (v: unknown) => boolean;
  /** Stage table for the progress heartbeat of that pipeline. */
  stages?: readonly { id: string; label: string; max: number }[];
}

/**
 * Declares a bot. The parts in `use` are the bot's resilience code: add `retry`, `journal`, `idempotency`
 * and the keys flow through every effect call. When the bundle is the process entry (the runner sets
 * `HAUNT_TIER`, or `--parts` is passed) it starts running; importing it in a test does nothing.
 */
export function defineBot(def: BotDef): BotDef {
  const frozen: BotDef = { tier: def.tier, use: PARTS.filter((p) => def.use.includes(p)), ...(def.onWrongOrder ? { onWrongOrder: def.onWrongOrder } : {}), ...(def.pipeline ? { pipeline: def.pipeline } : {}), ...(def.stages ? { stages: def.stages } : {}), ...(def.isInput ? { isInput: def.isInput } : {}) };
  if (process.argv.includes('--parts') || process.env.HAUNT_TIER !== undefined) {
    runBot(frozen).catch((e) => {
      process.stderr.write(`bot ${def.tier} crashed: ${e instanceof Error ? e.stack ?? e.message : String(e)}\n`);
      process.exit(1);
    });
  }
  return frozen;
}

const PATHS: Record<string, string> = {
  account: '/accounts', order: '/orders', charge: '/charges', email: '/emails', store: '/store', dispatch: '/shipments',
  notify: '/notifications', ticket: '/tickets', reply: '/replies', refund: '/refunds', discount: '/discounts',
};
const ORDER_FILE = /^ord-(\d{4})(\.dup)?\.json$/;

/** Orders in the folder, runtime.md section 20: by order number, original before `.dup`. */
export function listOrders(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => ORDER_FILE.test(f))
    .sort((a, b) => {
      const ma = ORDER_FILE.exec(a)!;
      const mb = ORDER_FILE.exec(b)!;
      return Number(ma[1]) - Number(mb[1]) || (ma[2] ? 1 : 0) - (mb[2] ? 1 : 0);
    });
}

export function orderIdOf(file: string): string {
  return file.replace(/(\.dup)?\.json$/, '');
}

function isOrderData(v: unknown): v is OrderData {
  const o = v as OrderData | null;
  return !!o && typeof o.id === 'string' && typeof o.email === 'string' && Array.isArray(o.items) && typeof o.total === 'number';
}

export async function runBot(def: BotDef): Promise<void> {
  if (process.argv.includes('--parts')) {
    process.stdout.write(`${JSON.stringify({ parts: def.use })}\n`);
    return;
  }
  const env = process.env;
  const lane = String(env.HAUNT_LANE ?? '1');
  const seed = env.HAUNT_SEED ?? '1';
  const provider = env.HAUNT_PROVIDER ?? 'http://127.0.0.1:7071';
  const ordersDir = env.HAUNT_ORDERS_DIR;
  if (!ordersDir) throw new Error('HAUNT_ORDERS_DIR is not set');
  const laneRoot = join(ordersDir, '..');
  const dirs = {
    orders: ordersDir, done: join(laneRoot, 'done'), failed: join(laneRoot, 'failed'),
    parked: join(laneRoot, 'parked'), quarantine: join(laneRoot, 'quarantine'),
  };
  for (const d of Object.values(dirs)) mkdirSync(d, { recursive: true });
  const runDir = env.HAUNT_RUN_DIR ?? join(tmpdir(), 'haunt', 'standalone');
  const scratch = join(runDir, `lane-${lane}`);
  mkdirSync(scratch, { recursive: true });
  const attempt = Number(env.HAUNT_ATTEMPT ?? '1') || 1;
  const workScale = Number(env.HAUNT_WORKSCALE ?? '1') || 1;
  let speed = Number(env.HAUNT_SPEED ?? '1') || 1;

  // Virtual 1x clock: sleeps shorten and `now()` runs faster as speed rises, so every ms constant in the SDK scales.
  let anchorReal = Date.now();
  let anchorVirtual = anchorReal;
  const now = () => anchorVirtual + (Date.now() - anchorReal) * speed;
  const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, Math.max(0, ms / speed)));
  const realMs = (ms: number) => Math.max(1, ms / speed);

  const use = def.use;
  const tier: TierDef = { ...tierById(def.tier), use };
  const hasPart = (p: Part) => use.includes(p);

  // ---- stdout channel, with event bookkeeping for the progress heartbeat and park reasons ----
  let cur: { order: string; stage: string; at: number } | null = null;
  let lastParkReason = 'breaker_open';
  let paused = false;
  const send = (m: Record<string, unknown>) => {
    if (m.type === 'progress') m = { ...m, type: 'stage_progress' };
    if (m.type === 'stage_start') { cur = { order: String(m.order), stage: String(m.stage), at: now() }; paused = false; }
    else if (m.type === 'stage_fail') paused = true; // no progress between a failure and its recovery (PROTOCOL.md rule 3)
    else if (m.type === 'recover_done') paused = false;
    else if (m.type === 'stage_done' || m.type === 'order_done' || m.type === 'order_failed' || m.type === 'order_parked') cur = null;
    if (m.type === 'order_parked') lastParkReason = String((m.detail as { reason?: string } | undefined)?.reason ?? 'breaker_open');
    process.stdout.write(`${JSON.stringify(m)}\n`);
  };
  const heartbeat = setInterval(() => {
    if (!cur || paused) return;
    const def_ = (def.stages ?? STAGES).find((s) => s.id === cur!.stage);
    const pct = Math.min(95, Math.floor(((now() - cur.at) / (def_?.max ?? 1000)) * 100));
    send({ type: 'stage_progress', order: cur.order, stage: cur.stage, detail: { pct, label: def_?.label ?? cur.stage } });
  }, Math.max(40, 300 / speed));
  heartbeat.unref();

  // ---- stdin channel ----
  // Wrong-order decision (design.md section 8): the bot asks, the runner answers once, and a restart asks again.
  let pendingDecision: { order: string; resolve: (r: { choice: DecisionChoice; source: DecisionSource }) => void } | null = null;
  const askRunner = async (q: DecisionQuestion): Promise<{ choice: DecisionChoice; source: DecisionSource }> => {
    const answer = new Promise<{ choice: DecisionChoice; source: DecisionSource }>((resolve) => { pendingDecision = { order: q.order, resolve }; });
    send({ k: 'decision_needed', order: q.order, kind: 'wrong_order', stage: q.stage, detectedAt: q.detectedAt, defaultChoice: q.defaultChoice });
    // A crash armed for this point lands here, while the decision is pending in the runner.
    await host.hook('mid_stage', { order: q.order, stage: q.stage });
    // Safety net for a harness that never answers: fall back to the bot's own policy.
    const net = setTimeout(() => pendingDecision?.resolve({ choice: q.defaultChoice, source: 'default' }), 30000);
    try {
      return await answer;
    } finally {
      clearTimeout(net);
      pendingDecision = null;
    }
  };
  const host = new ChaosHost({ parts: use, now, sleep, send, mode: 'child', decide: askRunner });
  let stdinClosed = false;
  let onGo: (() => void) | null = null;
  let onProceed: (() => void) | null = null;
  let onShutdown: (() => void) | null = null;
  const rl = createInterface({ input: process.stdin });
  rl.on('line', (line) => {
    let m: Record<string, unknown>;
    try {
      m = JSON.parse(line) as Record<string, unknown>;
    } catch {
      return;
    }
    if (m.k === 'speed' && typeof m.speed === 'number' && m.speed > 0) {
      anchorVirtual = now();
      anchorReal = Date.now();
      speed = m.speed;
    } else if (m.k === 'proceed') { onProceed?.(); host.release(); }
    else if (m.k === 'decision') {
      const choice = DECISION_CHOICES.find((c) => c === m.choice);
      if (choice && pendingDecision && (m.order === undefined || m.order === pendingDecision.order)) {
        pendingDecision.resolve({ choice, source: m.source === 'user' || m.source === 'timeout' ? m.source : 'default' });
      }
    }
    else if (m.k === 'shutdown') onShutdown?.();
    else host.control(m);
    if (m.k === 'go') onGo?.();
  });
  rl.on('close', () => {
    stdinClosed = true;
    onShutdown?.();
  });
  const waitFor = (set: (f: () => void) => void, ms: number) =>
    new Promise<void>((res) => {
      const t = setTimeout(res, realMs(ms));
      set(() => {
        clearTimeout(t);
        res();
      });
    });

  // ---- provider transport ----
  const call = async (path: string, init: RequestInit, timeoutMs: number) => {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), realMs(timeoutMs));
    try {
      const res = await fetch(`${provider}${path}`, { ...init, signal: ac.signal });
      const text = await res.text();
      let body: unknown = {};
      try {
        body = text ? JSON.parse(text) : {};
      } catch { /* non-JSON error page */ }
      const headers: Record<string, string> = {};
      res.headers.forEach((v, k) => { headers[k] = v; });
      return { status: res.status, body, headers };
    } finally {
      clearTimeout(t);
    }
  };
  const transport: Transport = {
    async post(kind, body, o) {
      const path = PATHS[kind] ?? (/^[a-z][a-z0-9_]{1,31}$/.test(kind) && kind !== 'tracking' && kind !== 'handoff' ? `/effects/${kind}` : undefined);
      if (!path) throw new Error(`unknown effect kind ${kind}`);
      const payload = kind === 'email' && body.template === undefined ? { ...body, template: 'confirmation' } : body;
      const headers: Record<string, string> = { 'content-type': 'application/json', 'x-haunt-phase': o.recovery ? 'recovery' : 'normal' };
      if (o.key !== null) headers['idempotency-key'] = o.key;
      return call(path, { method: 'POST', headers, body: JSON.stringify(payload) }, 1500);
    },
    async lookup(kind, key) {
      const q = `lane=${encodeURIComponent(lane)}&kind=${encodeURIComponent(kind)}&key=${encodeURIComponent(key)}`;
      const r = await call(`/lookup?${q}`, { method: 'GET', headers: { 'x-haunt-phase': 'recovery' } }, 1500);
      if (r.status !== 200) throw new Error(`lookup returned ${r.status}`);
      return r.body as { found: boolean; row?: Record<string, unknown> };
    },
  };

  // The lessons overlay (`haunt.policy`) the runner wrote for this lane, if any (spec 4).
  let policy: Policy | undefined;
  if (env.HAUNT_POLICY && existsSync(env.HAUNT_POLICY)) {
    try { policy = parsePolicy(JSON.parse(readFileSync(env.HAUNT_POLICY, 'utf8'))); } catch { /* an unreadable overlay is no overlay */ }
  }
  const sdk = new Sdk({ tier: def.tier, lane, use, host, transport, journalPath: join(scratch, 'journal.jsonl'), ...(policy ? { policy } : {}), ...(def.onWrongOrder ? { onWrongOrder: def.onWrongOrder } : {}) });
  host.bind(sdk);

  // ---- input handling ----
  let currentFile = '';
  const readOrder = async (): Promise<OrderData> => {
    let text: string;
    try {
      text = readFileSync(join(dirs.orders, currentFile), 'utf8');
    } catch (e) {
      throw new InputError('missing', `cannot read ${currentFile}: ${(e as NodeJS.ErrnoException).code ?? 'error'}`);
    }
    let v: unknown;
    try {
      v = JSON.parse(text);
    } catch {
      throw new InputError('malformed', `${currentFile} is not valid JSON`);
    }
    if (!(def.isInput ?? isOrderData)(v)) throw new InputError('malformed', `${currentFile} is not an order`);
    return v as OrderData;
  };

  // Transit polls sit outside sdk.effect, so they get the same retry / backoff rules here (runtime.md section 7).
  const pollTracking = async (shipment: string): Promise<boolean> => {
    await sleep(300);
    const base = hasPart('breaker') ? 5 : hasPart('retry') ? 3 : 1;
    let max = base;
    let learned = false;
    for (let n = 1; ; n++) {
      let failure: string;
      let status: number | null = null;
      let wrongOrder = false;
      try {
        const r = await call(`/tracking/${encodeURIComponent(shipment)}?lane=${encodeURIComponent(lane)}`, { method: 'GET' }, 800);
        const b = r.body as { status?: string };
        wrongOrder = r.status === 200 && b.status === 'wrong_order';
        if (r.status === 200 && b.status === 'delivered') { if (hasPart('breaker')) sdk.noteSuccess('tracking'); return true; }
        if (r.status === 200 && b.status === 'in_transit') { if (hasPart('breaker')) sdk.noteSuccess('tracking'); return false; }
        failure = r.status === 200 ? String(b.status ?? 'unexpected') : `status ${r.status}`;
        status = r.status === 200 ? 502 : r.status;
      } catch (e) {
        failure = e instanceof Error ? e.message : String(e);
      }
      // The customer's order is wrong (detect: transit): the SDK asks for a decision, it is not a transient failure.
      if (wrongOrder) throw new WrongOrder('transit');
      send({ type: 'stage_fail', order: curOrder, stage: 'transit', detail: { attempt: n, reason: failure } });
      if (hasPart('breaker')) sdk.noteFailure('tracking');
      // A learned lesson for this stage (spec 4): backoff and more attempts, for a bot with retry and no breaker.
      if (!hasPart('breaker') && hasPart('retry') && !learned) { const rule = backoffRule(policy, 'transit', status, failure); if (rule) { learned = true; max = Math.max(base, rule.maxAttempts ?? 5); } }
      if (n >= max) {
        // An exhausted breaker bot with an offline queue parks the order and resumes it when the breaker closes.
        if (hasPart('breaker') && hasPart('offline_queue')) throw new ParkSignal('breaker_open');
        throw new Error(`tracking failed: ${failure}`);
      }
      const backoff = hasPart('breaker') || learned;
      const action = backoff ? 'backoff' : 'retry';
      send({ type: 'recover_start', order: curOrder, stage: 'transit', detail: { action, attempt: n } });
      await host.hook('during_backoff', { order: curOrder, stage: 'transit' });
      await sleep(backoff ? 500 * 2 ** (n - 1) : 500);
      send({ type: 'recover_done', order: curOrder, stage: 'transit', detail: { action, attempt: n } });
    }
  };

  // Handoff sits outside sdk.effect too; a blocked handoff retries like tracking and then fails the order.
  const handoff = async (shipment: string): Promise<void> => {
    const base = hasPart('breaker') ? 5 : hasPart('retry') ? 3 : 1;
    let max = base;
    let learned = false;
    for (let n = 1; ; n++) {
      let failure: string;
      let status: number | null = null;
      let wrong = false;
      try {
        const r = await call(`/handoff/${encodeURIComponent(shipment)}?lane=${encodeURIComponent(lane)}`, { method: 'GET' }, 1500);
        const b = r.body as { status?: string };
        if (r.status === 200 && b.status === 'delivered') return;
        wrong = r.status === 200 && b.status === 'wrong_order';
        failure = r.status === 200 ? `handoff blocked: ${b.status ?? 'unexpected'}` : `status ${r.status}`;
        status = r.status === 200 ? 502 : r.status;
      } catch (e) {
        failure = e instanceof Error ? e.message : String(e);
      }
      // The customer got the wrong order (detect: handoff): the SDK asks for a decision, it is not a transient block.
      if (wrong) throw new WrongOrder('handoff');
      send({ type: 'stage_fail', order: curOrder, stage: 'handoff', detail: { attempt: n, reason: failure } });
      if (!hasPart('breaker') && hasPart('retry') && !learned) { const rule = backoffRule(policy, 'handoff', status, failure); if (rule) { learned = true; max = Math.max(base, rule.maxAttempts ?? 5); } }
      if (n >= max) throw new Error(failure);
      const backoff = hasPart('breaker') || learned;
      send({ type: 'recover_start', order: curOrder, stage: 'handoff', detail: { action: backoff ? 'backoff' : 'retry', attempt: n } });
      await sleep(backoff ? 500 * 2 ** (n - 1) : 500);
      send({ type: 'recover_done', order: curOrder, stage: 'handoff', detail: { action: backoff ? 'backoff' : 'retry', attempt: n } });
    }
  };

  let curOrder = '';
  const pipelineDeps: PipelineDeps = {
    sdk, tier, seed, lane, speed: 1 / workScale, attempt,
    readOrder: () => readOrder(),
    pollTracking,
    handoff,
    emit: send,
    async hook(point, ctx) {
      await host.hook(point, ctx);
      send({ k: 'at_point', point, ...ctx });
      await waitFor((f) => { onProceed = f; }, 2000);
      onProceed = null;
    },
   };
  const pipeline = def.pipeline ? def.pipeline(pipelineDeps) : new Pipeline(pipelineDeps);

  // ---- start: ready, wait for `go`, then startup hook and hello ----
  send({ k: 'ready' });
  await waitFor((f) => { onGo = f; }, 2000);
  await sdk.start();

  const move = (file: string, to: keyof typeof dirs) => {
    const from = join(dirs.orders, file);
    if (!existsSync(from)) return; // renamed to .haunted by missing_file: the runner restores it where it belongs
    renameSync(from, join(dirs[to], file));
  };

  // Parked orders: id -> why. Files in parked/ from a previous process life resume on the breaker rule.
  const parked = new Map<string, string>();
  const breakersClear = () => sdk.breakersClear(now());
  const resumeParked = (): boolean => {
    if (!hasPart('offline_queue')) return false;
    let resumed = false;
    for (const f of readdirSync(dirs.parked).filter((x) => ORDER_FILE.test(x)).sort()) {
      const id = orderIdOf(f);
      const reason = parked.get(id) ?? 'breaker_open';
      const ready = reason === 'missing_file' ? true : breakersClear();
      if (!ready) continue;
      renameSync(join(dirs.parked, f), join(dirs.orders, f));
      parked.delete(id);
      send({ type: 'order_resumed', order: id });
      resumed = true;
      break; // one at a time: its order_start must follow at once (PROTOCOL.md rule 23)
    }
    return resumed;
  };
  const parkedPending = () => hasPart('offline_queue') && (parked.size > 0 || readdirSync(dirs.parked).some((x) => ORDER_FILE.test(x)));

  let halted = false;
  for (;;) {
    const files = listOrders(dirs.orders);
    const file = files[0];
    if (!file) {
      if (resumeParked()) continue;
      if (parkedPending()) {
        await sleep(1000);
        continue;
      }
      break;
    }
    currentFile = file;
    curOrder = orderIdOf(file);
    // A missing_file restore can put a parked order straight back into orders/: say it resumed before its order_start (PROTOCOL.md rule 23).
    if (parked.delete(curOrder)) send({ type: 'order_resumed', order: curOrder });
    let result;
    try {
      result = await pipeline.run(curOrder);
    } catch (e) {
      if (e instanceof LaneHalted) {
        send({ type: 'lane_halted', detail: { reason: e.message } });
        halted = true;
        break;
      }
      throw e;
    }
    if (result === 'done' || result === 'skipped') move(file, 'done');
    else if (result === 'failed') move(file, 'failed');
    else if (result === 'quarantined') move(file, 'quarantine');
    else {
      parked.set(curOrder, lastParkReason);
      move(file, 'parked');
    }
    // Brief yield so a missing_file restore into parked/ is seen before the lane reports idle.
    await new Promise<void>((r) => setImmediate(r));
  }

  if (!halted) send({ k: 'idle' });
  sdk.close();
  if (!stdinClosed) await new Promise<void>((res) => { onShutdown = res; });
  process.exit(0);
}
