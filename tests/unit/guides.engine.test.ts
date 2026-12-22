// Vérifie chaque chapitre des guides avec Stockfish 19 :
// - le camp qui apprend ne commet pas d'erreur (moins de 7,5 points de chances de gain par coup) et finit au pire légèrement moins bien ;
// - un piège se termine par un vrai avantage, un « à éviter » par une vraie perte.
import { afterAll, describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { GUIDES } from '@/content/guides';
import { lineToWhite, terminalEval, tryMove, winp } from '@/lib/chess';
import { nodeEngine } from './nodeEngine';

const DEPTH = 14;
const all = GUIDES.flatMap((g) => g.chapters.filter((c) => c.kind !== 'partie').map((c) => ({ g, c })));

describe('guides vérifiés par Stockfish 19', () => {
  const e = nodeEngine();
  afterAll(() => e.terminate());
  it.each(all.map((x) => [`${x.g.id}/${x.c.id}`, x] as const))('%s', async (id, { g, c }) => {
    e.newGame();
    const game = new Chess();
    for (const s of (c.pre ?? '').split(' ').filter(Boolean)) tryMove(game, s);
    const s = g.side === 'w' ? 1 : -1;
    const value = async () => {
      const t = terminalEval(game);
      return s * (t ?? lineToWhite((await e.search(game.fen(), { depth: DEPTH })).lines[0], game.fen()));
    };
    let prev = await value();
    const bad: string[] = [];
    for (const m of c.moves.split(' ')) {
      const mine = game.turn() === g.side;
      expect(tryMove(game, m), `${id} : coup illégal ${m}`).not.toBeNull();
      const v = await value();
      if (mine && winp(prev) - winp(v) >= 7.5) bad.push(`${m} : ${prev} puis ${v}`);
      prev = v;
    }
    if (c.kind === 'eviter') return expect(prev, id).toBeLessThan(-250);
    expect(bad, id).toEqual([]);
    expect(prev, id).toBeGreaterThan(c.kind === 'piege' ? 120 : -100);
  });
});
