// Calibration du joueur simulé contre l'ancre Stockfish UCI_Elo 1320 (temps réel de partie : 700 ms).
// PARAMS='{"depth":4,"multipv":5,"temperature":70,"random":0.04}' ANCHOR_GAMES=10 npm run test:ladder -- anchor
import { it, afterAll } from 'vitest';
import { appendFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { softmaxPick, type WeakParams } from '@/lib/bots';
import { moveToUci, tryMove, uciToMove } from '@/lib/chess';
import { nodeEngine } from '../unit/nodeEngine';

const P: WeakParams = JSON.parse(process.env.PARAMS ?? '{"depth":7,"multipv":4,"temperature":40,"random":0.02}');
const N = Number(process.env.ANCHOR_GAMES ?? 10);
const ANCHOR = Number(process.env.ANCHOR_ELO ?? 1320);
const engine = nodeEngine();
afterAll(() => engine.terminate());

async function simMove(c: Chess) {
  const legal = c.moves({ verbose: true });
  if (Math.random() < P.random) {
    const caps = legal.filter((m) => m.captured);
    const pool = caps.length && Math.random() < 0.5 ? caps : legal;
    return moveToUci(pool[Math.floor(Math.random() * pool.length)]);
  }
  const r = await engine.search(c.fen(), { depth: P.depth, multipv: Math.min(P.multipv, legal.length), skill: 20 });
  return softmaxPick(r.lines, P.temperature, Math.random()) ?? r.best;
}

it(`simulé ${JSON.stringify(P)} contre Stockfish ${ANCHOR}`, async () => {
  let pts = 0;
  for (let g = 0; g < N; g++) {
    const simWhite = g % 2 === 0;
    const c = new Chess();
    engine.newGame();
    while (!c.isGameOver() && c.history().length < 240) {
      const sim = (c.turn() === 'w') === simWhite;
      const uci = sim ? await simMove(c) : (await engine.search(c.fen(), { movetime: 700, elo: ANCHOR })).best;
      if (!uci || !tryMove(c, uciToMove(uci))) break;
    }
    const w = c.isCheckmate() ? (c.turn() === 'w' ? 0 : 1) : 0.5;
    pts += simWhite ? w : 1 - w;
  }
  appendFileSync(process.env.ANCHOR_OUT ?? 'anchor-results.txt', `RESULT ${JSON.stringify(P)} vs ${ANCHOR}: ${pts}/${N}\n`);
});
