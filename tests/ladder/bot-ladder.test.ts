// Échelle des bots : des parties entre bots voisins, couleurs alternées. Le plus fort doit marquer plus de la moitié des points.
// Long (plusieurs minutes) : npm run test:ladder. LADDER_GAMES règle le nombre de parties par paire.
import { describe, expect, it, afterAll } from 'vitest';
import { appendFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { findBot, pickBotMove, type Bot } from '@/lib/bots';
import { tryMove, uciToMove } from '@/lib/chess';
import { nodeEngine } from '../unit/nodeEngine';

const GAMES = Number(process.env.LADDER_GAMES ?? 6);
const engine = nodeEngine();
afterAll(() => engine.terminate());

async function play(white: Bot, black: Bot) {
  const c = new Chess();
  engine.newGame();
  while (!c.isGameOver() && c.history().length < 240) {
    const bot = c.turn() === 'w' ? white : black;
    const uci = await pickBotMove(engine, c.fen(), c.history(), bot, Math.random, { movetime: 120 });
    if (!uci || !tryMove(c, uciToMove(uci))) break;
  }
  if (c.isCheckmate()) return c.turn() === 'w' ? 0 : 1; // points des Blancs
  return 0.5;
}

const ALL_PAIRS: [string, string][] = [['leo', 'ines'], ['ines', 'hugo'], ['hugo', 'camille'], ['camille', 'mathis'], ['mathis', 'chloe'], ['chloe', 'antoine'], ['antoine', 'julien']];
// LADDER_PAIRS=leo-ines,chloe-antoine pour lancer quelques paires seulement (en parallèle, dans plusieurs processus).
const PAIRS = process.env.LADDER_PAIRS ? ALL_PAIRS.filter(([a, b]) => process.env.LADDER_PAIRS!.split(',').includes(`${a}-${b}`)) : ALL_PAIRS;

describe('échelle des bots', () => {
  for (const [weakId, strongId] of PAIRS) {
    it(`${strongId} bat ${weakId}`, async () => {
      const weak = findBot(weakId), strong = findBot(strongId);
      let strongPts = 0;
      for (let g = 0; g < GAMES; g++) {
        const strongWhite = g % 2 === 0;
        const w = await play(strongWhite ? strong : weak, strongWhite ? weak : strong);
        strongPts += strongWhite ? w : 1 - w;
      }
      appendFileSync(process.env.LADDER_OUT ?? 'ladder-results.txt', `${strong.name} (${strong.elo}) contre ${weak.name} (${weak.elo}) : ${strongPts} / ${GAMES}\n`);
      expect(strongPts).toBeGreaterThan(GAMES / 2);
    });
  }
});
