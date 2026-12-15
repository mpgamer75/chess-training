import { describe, expect, it, afterAll } from 'vitest';
import { analyzeGame, classifyGame, accuracyOf, performanceFromAccuracy } from '@/lib/review';
import { GAMES } from '@/content/games';
import { START_FEN, fr } from '@/lib/chess';
import { nodeEngine } from './nodeEngine';

describe('formules', () => {
  it('précision d\'un coup parfait = 100, décroissante', () => {
    expect(Math.round(accuracyOf(0))).toBe(100);
    expect(accuracyOf(10)).toBeLessThan(accuracyOf(5));
  });
  it('estimation de performance monotone', () => {
    expect(performanceFromAccuracy(60)!).toBeLessThan(performanceFromAccuracy(80)!);
    expect(performanceFromAccuracy(null)).toBeNull();
  });
});

describe('Revue de la partie de l\'Opéra (référence CLAUDE.md)', () => {
  const e = nodeEngine();
  afterAll(() => e.terminate());
  it('donne les notes attendues', async () => {
    const g = GAMES.find((x) => x.id === 'opera')!;
    const sans = g.moves.split(' ');
    const a = await analyzeGame(e, { startFen: START_FEN, sans }, 12, 'Stockfish 19');
    const at = (san: string, color: 'w' | 'b') => {
      const i = sans.findIndex((s, j) => s === san && (j % 2 === 0) === (color === 'w'));
      return a.plies[i].k;
    };
    console.log('Précision', a.acc, sans.map((s, i) => `${fr(s)}:${a.plies[i].k}`).join(' '));
    expect(a.plies).toHaveLength(sans.length);
    expect(a.evals).toHaveLength(sans.length + 1);
    expect(a.acc.w!).toBeGreaterThan(92);
    expect(at('Nxb5', 'w')).toBe('brill');
    // Stockfish 19 voit que la faute noire est 9...b5 (et non 10...cxb5 comme Stockfish 10).
    expect(['inac', 'mist', 'blun']).toContain(at('b5', 'b'));
    expect(at('Rxd7', 'w')).toBe('brill');
    expect(at('Qb8+', 'w')).toBe('brill');
    expect(at('O-O-O', 'w')).toBe('great');
    expect(['best', 'great', 'brill']).toContain(at('Bxd7+', 'w'));
    expect(at('Rd8#', 'w')).toBe('best');
    expect(at('e4', 'w')).toBe('book');
  });
});

describe('classifyGame', () => {
  it('rejette rien et compte les notes', () => {
    const a = classifyGame([START_FEN], [], [{ w: 20 }], 12, 'x');
    expect(a.plies).toEqual([]);
    expect(a.acc).toEqual({ w: null, b: null });
  });
});
