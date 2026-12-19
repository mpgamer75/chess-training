// Nouveau joueur simulé (fautes humaines) contre l'ancien (coups au hasard), au même Elo.
// Le nouveau doit être « un peu plus fort » : environ 55 à 70 % des points.
// LEVELS=250,400 VERSUS_GAMES=20 npm run test:ladder -- versus-old
import { it, afterAll } from 'vitest';
import { appendFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { softmaxPick, weakMove, weakParams } from '@/lib/bots';
import type { Engine } from '@/lib/engine/uci';
import { moveToUci, tryMove, uciToMove } from '@/lib/chess';
import { nodeEngine } from '../unit/nodeEngine';

const GAMES = Number(process.env.VERSUS_GAMES ?? 20);
const LEVELS = (process.env.LEVELS ?? '250,400,600,800,1000,1200').split(',').map(Number);
/** Pour essayer d'autres réglages du nouveau joueur sans toucher au code : VERSUS_PARAMS='{"mistake":0.3}'. */
const OVERRIDE = JSON.parse(process.env.VERSUS_PARAMS ?? '{}');
const engine = nodeEngine();
afterAll(() => engine.terminate());

/** L'ancienne version (avant décembre 2026), gardée ici comme référence. */
const OLD: [number, { depth: number; multipv: number; temperature: number; random: number }][] = [
  [250, { depth: 1, multipv: 14, temperature: 420, random: 0.38 }],
  [400, { depth: 1, multipv: 12, temperature: 330, random: 0.28 }],
  [600, { depth: 1, multipv: 10, temperature: 260, random: 0.2 }],
  [800, { depth: 1, multipv: 8, temperature: 200, random: 0.14 }],
  [1000, { depth: 2, multipv: 8, temperature: 160, random: 0.1 }],
  [1200, { depth: 2, multipv: 7, temperature: 120, random: 0.07 }],
];
async function oldMove(e: Engine, fen: string, elo: number) {
  const p = OLD.find(([x]) => x === elo)![1];
  const c = new Chess(fen);
  const legal = c.moves({ verbose: true });
  if (Math.random() < p.random) {
    const caps = legal.filter((m) => m.captured);
    const pool = caps.length && Math.random() < 0.5 ? caps : legal;
    return moveToUci(pool[Math.floor(Math.random() * pool.length)]);
  }
  const r = await e.search(fen, { depth: p.depth, multipv: Math.min(p.multipv, legal.length), skill: 20 });
  return softmaxPick(r.lines, p.temperature, Math.random()) ?? r.best;
}

for (const elo of LEVELS) {
  it(`nouveau ${elo} contre ancien ${elo}`, async () => {
    let pts = 0;
    for (let g = 0; g < GAMES; g++) {
      const newWhite = g % 2 === 0;
      const c = new Chess();
      engine.newGame();
      while (!c.isGameOver() && c.history().length < 240) {
        const isNew = (c.turn() === 'w') === newWhite;
        const uci = isNew ? await weakMove(engine, c.fen(), { ...weakParams(elo), ...OVERRIDE }) : await oldMove(engine, c.fen(), elo);
        if (!uci || !tryMove(c, uciToMove(uci))) break;
      }
      const w = c.isCheckmate() ? (c.turn() === 'w' ? 0 : 1) : 0.5;
      pts += newWhite ? w : 1 - w;
    }
    appendFileSync(process.env.VERSUS_OUT ?? 'versus-results.txt', `nouveau ${elo} ${JSON.stringify(OVERRIDE)} contre ancien ${elo} : ${pts} / ${GAMES}\n`);
  });
}
