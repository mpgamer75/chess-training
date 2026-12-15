import { describe, expect, it, afterAll } from 'vitest';
import { parseInfo } from '@/lib/engine/uci';
import { nodeEngine } from './nodeEngine';

describe('parseInfo', () => {
  it('lit une ligne MultiPV en centipions', () => {
    const l = parseInfo('info depth 12 seldepth 18 multipv 2 score cp -34 nodes 1000 nps 1 pv e7e5 g1f3');
    expect(l).toEqual({ multipv: 2, depth: 12, cp: -34, mate: null, pv: ['e7e5', 'g1f3'] });
  });
  it('lit un mat et ignore les bornes', () => {
    expect(parseInfo('info depth 5 multipv 1 score mate 2 pv d1h5')?.mate).toBe(2);
    expect(parseInfo('info depth 5 multipv 1 score cp 10 lowerbound pv d1h5')).toBeNull();
  });
});

describe('Engine (Stockfish 19 en Node)', () => {
  const e = nodeEngine();
  afterAll(() => e.terminate());
  it('trouve le mat en un', async () => {
    const r = await e.search('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', { depth: 8 });
    expect(r.best).toBe('d1d8');
    expect(r.lines[0].mate).toBe(1);
  });
  it('une recherche interruptible cède la place', async () => {
    const slow = e.search('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { depth: 40, interruptible: true });
    const fast = e.search('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', { depth: 6 });
    const [, r] = await Promise.all([slow, fast]);
    expect(r.best).toBe('d1d8');
  });
});
