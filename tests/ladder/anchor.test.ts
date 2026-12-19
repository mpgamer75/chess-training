// Calibration du joueur simulé contre l'ancre Stockfish UCI_Elo 1320 (temps réel de partie : 700 ms).
// SIM_ELO=1200 ANCHOR_GAMES=10 npm run test:ladder -- anchor   (ou PARAMS='{"depth":4,...}' pour essayer d'autres réglages)
import { it, afterAll } from 'vitest';
import { appendFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { weakMove, weakParams, type WeakParams } from '@/lib/bots';
import { tryMove, uciToMove } from '@/lib/chess';
import { nodeEngine } from '../unit/nodeEngine';

const P: WeakParams = process.env.PARAMS ? JSON.parse(process.env.PARAMS) : weakParams(Number(process.env.SIM_ELO ?? 1320));
const N = Number(process.env.ANCHOR_GAMES ?? 10);
const ANCHOR = Number(process.env.ANCHOR_ELO ?? 1320);
const engine = nodeEngine();
afterAll(() => engine.terminate());

const simMove = (c: Chess) => weakMove(engine, c.fen(), P);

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
