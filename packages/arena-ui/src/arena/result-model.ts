import type { LaneCard } from './laps-model';

export interface LaneResult { word: 'Survived' | 'Failed'; ok: boolean; reason: string; advice: string }

/** One word, one reason and one line of advice per lane (ux-overhaul, Result card). Pure. */
export function resultOf(c: Pick<LaneCard, 'orders'>): LaneResult {
  const o = c.orders;
  const lost = o.cancelled + o.quarantined;
  const total = o.done + o.cancelled + o.parked + o.quarantined;
  if (o.quarantined > 0) return { word: 'Failed', ok: false, reason: `${o.quarantined} order${o.quarantined > 1 ? 's' : ''} did the same work twice and were locked away.`, advice: 'Add No double charge so a repeated step is recognised.' };
  if (o.cancelled > 0) return { word: 'Failed', ok: false, reason: `${o.cancelled} of ${total} orders could not be finished.`, advice: 'Add Retry and Journal so a timeout or crash does not lose the order.' };
  if (o.parked > 0) return { word: 'Survived', ok: true, reason: `${o.done} finished, ${o.parked} set aside to resume.`, advice: 'Park and resume kept the bot safe. Finish the parked work.' };
  if (lost === 0 && o.done > 0) return { word: 'Survived', ok: true, reason: `All ${o.done} orders finished.`, advice: 'No fix needed for this run.' };
  return { word: 'Failed', ok: false, reason: 'Nothing finished.', advice: 'Start with Retry, then add Journal.' };
}
