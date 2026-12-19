import { describe, expect, it } from 'vitest';
import { buildQueue, dayKey, isDue, schedule, type MistakeDeck } from '@/lib/client/mistakes';

const now = new Date(2026, 11, 18, 10, 0);

describe('répétition espacée des erreurs (Leitner)', () => {
  it('ratée ou réponse vue : revient le lendemain, en boîte 0', () => {
    const c = schedule(undefined, false, now);
    expect(c).toMatchObject({ box: 0, due: '2026-12-19', last: 'ko', reps: 1 });
    const again = schedule({ box: 3, due: '2026-12-18', last: 'ok', reps: 4, at: '' }, false, now);
    expect(again).toMatchObject({ box: 0, due: '2026-12-19', reps: 5 });
  });

  it('trouvée : 3, puis 7, puis 21 jours, et reste à 21', () => {
    let c = schedule(undefined, false, now);
    c = schedule(c, true, now);
    expect(c).toMatchObject({ box: 1, due: '2026-12-21', last: 'ok' });
    c = schedule(c, true, now);
    expect(c).toMatchObject({ box: 2, due: '2026-12-25' });
    c = schedule(c, true, now);
    expect(c).toMatchObject({ box: 3, due: '2027-01-08' });
    c = schedule(c, true, now);
    expect(c).toMatchObject({ box: 3, due: '2027-01-08' });
  });

  it('une nouvelle position trouvée du premier coup revient après 3 jours', () => {
    expect(schedule(undefined, true, now)).toMatchObject({ box: 1, due: '2026-12-21' });
  });

  it('échéance au jour près, en heure locale', () => {
    expect(dayKey(now)).toBe('2026-12-18');
    expect(isDue({ box: 0, due: '2026-12-18', last: 'ko', reps: 1, at: '' }, now)).toBe(true);
    expect(isDue({ box: 0, due: '2026-12-19', last: 'ko', reps: 1, at: '' }, now)).toBe(false);
  });

  it("file du jour : d'abord les positions dues (les plus en retard d'abord), puis les nouvelles", () => {
    const items = ['a', 'b', 'c', 'd', 'e'].map((key) => ({ key }));
    const deck: MistakeDeck = {
      a: { box: 1, due: '2026-12-17', last: 'ok', reps: 2, at: '' },
      b: { box: 0, due: '2026-12-10', last: 'ko', reps: 1, at: '' },
      c: { box: 2, due: '2026-12-30', last: 'ok', reps: 3, at: '' },
    };
    const q = buildQueue(items, deck, now);
    expect(q.queue.map((m) => m.key)).toEqual(['b', 'a', 'd', 'e']);
    expect(q).toMatchObject({ due: 2, fresh: 2, next: '2026-12-30' });
  });
});
