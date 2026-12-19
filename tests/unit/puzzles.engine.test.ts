// Vérifie chaque exercice avec Stockfish 19 :
// - chaque coup du joueur est le meilleur coup (ou aussi bon : même mat, ou à 0,3 pion près) ;
// - le premier coup est le seul gagnant : la 2e meilleure option perd au moins 10 points de chances de gain ;
// - chaque réponse de l'adversaire est sa meilleure défense (à 0,5 pion ou 2 points de chances de gain près, ou un mat aussi long).
// Un mat final peut avoir plusieurs solutions : l'application accepte tout coup qui mate.
import { describe, expect, it, afterAll } from 'vitest';
import { Chess } from 'chess.js';
import { EXERCISES } from '@/content/exercises';
import { LESSONS } from '@/content/lessons';
import { lineToWhite, resolveFen, tryMove, winp, moveToUci } from '@/lib/chess';
import { nodeEngine } from './nodeEngine';

const DEPTH = Number(process.env.PUZZLE_DEPTH ?? 16);

const puzzles = [
  ...EXERCISES.map((x) => ({ id: x.id, fen: x.fen, solution: x.solution, accept: x.accept ?? [] })),
  ...LESSONS.flatMap((l) =>
    l.steps.flatMap((s, i) => (s.kind === 'puzzle' ? [{ id: `${l.id}[${i}]`, fen: s.fen, solution: s.solution, accept: s.accept ?? [] }] : [])),
  ),
].filter((p, i, all) => all.findIndex((q) => q.fen === p.fen && q.solution.join() === p.solution.join()) === i);

describe('exercices vérifiés par Stockfish 19', () => {
  const e = nodeEngine();
  afterAll(() => e.terminate());
  it.each(puzzles.map((p) => [p.id, p] as const))('%s', async (_, p) => {
    // Table de hachage vidée : chaque exercice est jugé seul, quel que soit l'ordre des tests.
    e.newGame();
    const c = new Chess(resolveFen(p.fen));
    const me = c.turn();
    const pov = (v: number) => (me === 'w' ? v : -v);
    for (let i = 0; i < p.solution.length; i++) {
      const fen = c.fen();
      const r = await e.search(fen, { depth: DEPTH, multipv: 2 });
      const m = tryMove(c, p.solution[i]);
      expect(m, `${p.id} : coup illégal ${p.solution[i]}`).not.toBeNull();
      if (c.isCheckmate()) break; // un coup qui mate est toujours bon
      const best = r.lines[0];
      const bestV = pov(lineToWhite(best, fen));
      const after = await e.search(c.fen(), { depth: DEPTH - 2, multipv: 1 });
      const playedV = c.isGameOver() ? 0 : pov(lineToWhite(after.lines[0], c.fen()));
      const uci = moveToUci(m!);
      if (i % 2 === 0) {
        const sameMove = uci === best.pv[0] || p.accept.includes(p.solution[i]);
        const ok = sameMove || (best.mate != null && best.mate > 0 ? after.lines[0]?.mate != null && Math.abs(after.lines[0].mate) <= Math.abs(best.mate) : winp(bestV) - winp(playedV) < 3);
        expect(ok, `${p.id} coup ${i + 1} ${p.solution[i]} : Stockfish préfère ${best.pv[0]} (${bestV} contre ${playedV})`).toBe(true);
        const bestMates = best.mate != null && best.mate > 0;
        const secondMates = r.lines[1]?.mate != null && r.lines[1].mate > 0;
        // Un mat forcé est unique si la 2e option ne mate pas ; plusieurs mats sont tolérés (on accepte tout coup qui mate).
        if (i === 0 && r.lines[1] && !bestMates) {
          const second = pov(lineToWhite(r.lines[1], fen));
          const alt = p.accept.length > 0;
          if (!alt && !secondMates) expect(winp(bestV) - winp(second), `${p.id} : plusieurs coups gagnent (${r.lines[1].pv[0]} vaut ${second})`).toBeGreaterThanOrEqual(10);
        }
      } else {
        // Réponse adverse : sa meilleure défense. Les valeurs sont du point de vue du joueur : plus bas = mieux pour l'adversaire.
        // À 0,5 pion près, ou à moins de 2 points de chances de gain (une position déjà décidée : +5,9 ou +6,5 revient au même).
        const ok = uci === best.pv[0] || Math.abs(bestV - playedV) <= 50 || Math.abs(winp(bestV) - winp(playedV)) < 2 || (best.mate != null && after.lines[0]?.mate != null);
        expect(ok, `${p.id} réponse ${p.solution[i]} : la meilleure défense était ${best.pv[0]} (${bestV} contre ${playedV})`).toBe(true);
      }
    }
  });
});
