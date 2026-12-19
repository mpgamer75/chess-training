// Force réelle des bots : chaque bot joue contre lui-même avec ses réglages de partie, puis la revue de l'app
// (profondeur 12, comme « Rapide ») note ses coups. On compare la « performance estimée » de la revue à l'Elo affiché.
// BOTS=chloe,antoine STRENGTH_GAMES=4 npm run test:ladder -- strength
import { it, afterAll } from 'vitest';
import { appendFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { BOTS, findBot, pickBotMove } from '@/lib/bots';
import { START_FEN, tryMove, uciToMove } from '@/lib/chess';
import { analyzeGame, performanceFromAccuracy } from '@/lib/review';
import { nodeEngine } from '../unit/nodeEngine';

const GAMES = Number(process.env.STRENGTH_GAMES ?? 4);
const IDS = (process.env.BOTS ?? BOTS.map((b) => b.id).join(',')).split(',');
// Un seul moteur par processus (une deuxième instance du module wasm ne retrouve pas son binaire) : il joue, puis il juge.
const player = nodeEngine();
const judge = player;
afterAll(() => player.terminate());

for (const id of IDS) {
  it(`force de ${id}`, async () => {
    const bot = findBot(id);
    const accs: number[] = [];
    const blunders: number[] = [];
    for (let g = 0; g < GAMES; g++) {
      const c = new Chess();
      player.newGame();
      while (!c.isGameOver() && c.history().length < 200) {
        const uci = await pickBotMove(player, c.fen(), c.history(), bot);
        if (!uci || !tryMove(c, uciToMove(uci))) break;
      }
      const a = await analyzeGame(judge, { startFen: START_FEN, sans: c.history() }, 12, 'Stockfish 19');
      for (const side of ['w', 'b'] as const) {
        if (a.acc[side] != null) accs.push(a.acc[side]!);
        blunders.push(a.counts[side].blun ?? 0);
      }
    }
    const acc = accs.reduce((x, y) => x + y, 0) / accs.length;
    const blun = blunders.reduce((x, y) => x + y, 0) / blunders.length;
    appendFileSync(
      process.env.STRENGTH_OUT ?? 'strength-results.txt',
      JSON.stringify({ id, elo: bot.elo, games: GAMES, acc: +acc.toFixed(1), perf: performanceFromAccuracy(acc), blunders: +blun.toFixed(2) }) + '\n',
    );
  });
}
