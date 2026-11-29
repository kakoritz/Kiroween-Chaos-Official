import { describe, expect, it } from 'vitest';
import { resultOf } from '../src/arena/result-model';

const o = (done: number, cancelled = 0, parked = 0, quarantined = 0) => ({ orders: { done, cancelled, parked, quarantined } });

describe('result card words', () => {
  it('all done survives', () => { const r = resultOf(o(5)); expect(r.word).toBe('Survived'); expect(r.ok).toBe(true); });
  it('cancelled orders fail and advise Retry and Journal', () => { const r = resultOf(o(3, 2)); expect(r.word).toBe('Failed'); expect(r.advice).toMatch(/Retry and Journal/); });
  it('quarantined (repeated work) advises No double charge', () => { const r = resultOf(o(4, 0, 0, 1)); expect(r.word).toBe('Failed'); expect(r.advice).toMatch(/No double charge/); });
  it('parked orders still survive', () => { expect(resultOf(o(4, 0, 1)).ok).toBe(true); });
  it('nothing finished fails', () => { expect(resultOf(o(0)).word).toBe('Failed'); });
});
