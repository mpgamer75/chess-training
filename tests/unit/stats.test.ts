import { describe, expect, it } from 'vitest';
import { botTable, summary, myGrades, openingTable, accuracySeries } from '@/lib/stats';
import { softmaxPick, weakParams, bookMove, BOTS, thinkTime, humanMove } from '@/lib/bots';
import { acceptsDraw, customBot, findBot, pickBotMove } from '@/lib/bots';
import { findStudy, LineBook, repertoireLines } from '@/lib/lineBook';
import { playSans, START_FEN } from '@/lib/chess';
import { playerRating } from '@/lib/stats';
import type { Engine, SearchOptions } from '@/lib/engine/uci';
import type { GameSummary } from '@/lib/client/store';

const g = (o: Partial<GameSummary>): GameSummary => ({
  id: Math.random().toString(36), created_at: '2026-12-01T10:00:00Z', source: 'jouer', white: 'Toi', black: 'Mathis (1000)', player_color: 'w', level: 'Bot 1000',
  result: '1-0', termination: 'mat', opening: 'Partie italienne (Giuoco Piano)', ply_count: 40, acc_w: 80, acc_b: 70, depth: 14, analyzed: true,
  counts: { w: { best: 10, blun: 1 }, b: { best: 8, blun: 2 } }, ...o,
});

describe('statistiques', () => {
  const games = [
    g({ result: '0-1', acc_w: 60 }),
    g({ result: '1/2-1/2' }),
    g({}),
    g({ level: 'Bot 1400', black: 'Antoine (1400)', result: '0-1', player_color: 'w' }),
    g({ player_color: 'b', white: 'Chloé (1200)', black: 'Toi', level: 'Bot 1200', result: '0-1', acc_b: 90, opening: null }),
    g({ source: 'import', level: null, player_color: null, analyzed: false, acc_w: null, counts: null }),
  ];
  it('tableau par bot', () => {
    const t = botTable(games);
    expect(t.map((r) => r.elo)).toEqual([1000, 1200, 1400]);
    const m = t[0];
    expect(m).toMatchObject({ games: 3, win: 1, draw: 1, loss: 1, score: 50, name: 'Mathis' });
    expect(t[1]).toMatchObject({ win: 1, score: 100, acc: 90 });
  });
  it('résumé et niveau estimé', () => {
    const s = summary(games);
    expect(s).toMatchObject({ games: 6, win: 2, draw: 1, loss: 2, scorePct: 50, analyzed: 5 });
    expect(s.level).toBeGreaterThan(1000);
    expect(s.level).toBeLessThan(1250); // 2,5 sur 5 contre une moyenne de 1120
  });
  it('Elo estimé : égal au bot à 50 %, borné si tout est gagné, absent sous 3 parties', () => {
    const at = (result: string) => g({ result: result as GameSummary['result'] });
    expect(playerRating([at('1-0'), at('0-1')])).toBeNull();
    expect(playerRating([at('1-0'), at('0-1'), at('1/2-1/2')])).toBe(1000);
    const wins = playerRating(Array.from({ length: 5 }, () => at('1-0')))!;
    expect(wins).toBeGreaterThan(1200);
    expect(wins).toBeLessThan(1600);
    expect(playerRating(Array.from({ length: 5 }, () => at('0-1')))!).toBeLessThan(800);
  });
  it('ouvertures regroupées par famille', () => {
    const t = openingTable([g({ opening: 'Défense sicilienne : variante Najdorf' }), g({ opening: 'Défense sicilienne : dragon' }), g({ opening: 'Défense sicilienne' })]);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ name: 'Défense sicilienne', games: 3 });
  });
  it('notes de mes coups seulement', () => {
    const r = myGrades(games);
    expect(r.games).toBe(5);
    expect(r.total.blun).toBe(1 * 4 + 2); // 4 parties avec les Blancs (1 gaffe), 1 avec les Noirs (2)
  });
  it('ouvertures et série de précision', () => {
    expect(openingTable(games)[0]).toMatchObject({ name: 'Partie italienne (Giuoco Piano)', games: 4 });
    expect(accuracySeries(games)).toHaveLength(5);
  });
});

describe('bots', () => {
  it('paramètres du joueur simulé : plus fort quand l\'Elo monte', () => {
    const a = weakParams(250), b = weakParams(800), c = weakParams(1300);
    expect(a.mistake).toBeGreaterThan(b.mistake);
    expect(b.mistake).toBeGreaterThan(c.mistake);
    expect(a.care).toBeLessThan(c.care);
    expect(a.temperature).toBeGreaterThan(c.temperature);
    expect(a.depth).toBeLessThan(c.depth);
  });
  it('softmax : le meilleur coup domine à basse température', () => {
    const lines = [{ multipv: 1, depth: 5, cp: 100, mate: null, pv: ['e2e4'] }, { multipv: 2, depth: 5, cp: -300, mate: null, pv: ['a2a3'] }];
    let best = 0;
    for (let i = 0; i < 100; i++) if (softmaxPick(lines, 40, i / 100) === 'e2e4') best++;
    expect(best).toBeGreaterThan(95);
    let low = 0;
    for (let i = 0; i < 100; i++) if (softmaxPick(lines, 400, i / 100) === 'e2e4') low++;
    expect(low).toBeLessThan(best);
  });
  it('faute humaine : prend la pièce offerte, voit le mat en un, ne joue pas au hasard', () => {
    const rng = () => 0.5;
    // La dame noire en d4 est offerte au cavalier f3.
    expect(humanMove('rnb1kbnr/pppp1ppp/8/4p3/3q4/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 3', { noise: 50, care: 0 }, rng)).toBe('f3d4');
    // Mat du couloir en un.
    expect(humanMove('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', { noise: 160, care: 0 }, rng)).toBe('a1a8');
    // Sans prise ni échec, il développe une pièce ou occupe le centre au lieu d'un coup de bord.
    const first = humanMove('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { noise: 0, care: 0 }, rng);
    expect(['e2e4', 'd2d4', 'g1f3', 'b1c3']).toContain(first);
  });
  it('faute humaine attentive : ne pose pas sa dame en prise', () => {
    // Dxd7+ ? La dame serait prise par le fou c8 (ou le roi). Un joueur attentif ne la joue pas.
    const fen = 'rnbqkbnr/pppppppp/8/8/8/3Q4/PPPPPPPP/RNB1KBNR w KQkq - 0 1';
    let careless = 0, careful = 0;
    for (let i = 0; i < 50; i++) {
      const r = () => ((i * 37) % 100) / 100;
      if (humanMove(fen, { noise: 40, care: 0 }, r) === 'd3d7') careless++;
      if (humanMove(fen, { noise: 40, care: 1 }, r) === 'd3d7') careful++;
    }
    expect(careful).toBeLessThanOrEqual(careless);
    expect(careful).toBe(0);
  });
  it('livre d\'ouverture', () => {
    const chloe = BOTS.find((b) => b.id === 'chloe')!;
    expect(bookMove(chloe, START_FEN, 0)).toBe('e4');
    expect(bookMove(chloe, playSans(START_FEN, ['h4']).fen(), 0)).toBeNull();
  });
  it('le répertoire suit les transpositions', () => {
    const lb = new LineBook(repertoireLines(['guide:londres']));
    expect(lb.moves(START_FEN)).toEqual(['d4']);
    // 1.d4 Cf6 2.Ff4 d5 3.e3 : même position que 1.d4 d5 2.Ff4 Cf6 3.e3.
    expect(lb.moves(playSans(START_FEN, ['d4', 'Nf6', 'Bf4', 'd5', 'e3']).fen())).toContain('e6');
    expect(findStudy('guide:londres')).toMatchObject({ side: 'w', name: 'Système de Londres' });
    expect(findStudy('guide:nimporte')).toBeNull();
  });
  it('tous les répertoires des bots existent', () => {
    for (const b of BOTS) for (const r of [...(b.book?.w ?? []), ...(b.book?.b ?? [])]) expect(repertoireLines([r]).length, `${b.id} ${r}`).toBeGreaterThan(0);
  });
  it('bot sur mesure : Elo borné, retrouvé par son identifiant', () => {
    expect(findBot('custom-1350').elo).toBe(1350);
    expect(findBot('custom-9999').elo).toBe(3190);
    expect(customBot(10).elo).toBe(250);
  });
  it('nulle : refusée tôt ou si le bot est mieux, acceptée s\'il est moins bien', () => {
    expect(acceptsDraw(-500, 10)).toBe(false);
    expect(acceptsDraw(-120, 30)).toBe(true);
    expect(acceptsDraw(0, 30)).toBe(false);
    expect(acceptsDraw(0, 70)).toBe(true);
    expect(acceptsDraw(200, 90)).toBe(false);
  });
  it('le bot transmet l\'historique et réduit son temps en zeitnot', async () => {
    let seen: SearchOptions = {};
    const fake = { search: async (_: string, o: SearchOptions) => { seen = o; return { best: 'a2a3', lines: [], depth: 1 }; } } as unknown as Engine;
    const history = { fen: START_FEN, moves: ['h2h4', 'h7h5'] };
    await pickBotMove(fake, playSans(START_FEN, ['h4', 'h5']).fen(), ['h4', 'h5'], findBot('custom-1500'), () => 0.5, { history, clockMs: 4000 });
    expect(seen.history).toEqual(history);
    expect(seen.movetime).toBe(100);
    expect(thinkTime(1500, 30, 1, 4000)).toBeLessThanOrEqual(120);
  });
  it('temps de réflexion jamais sous 750 ms', () => {
    for (const b of BOTS) for (const r of [0, 0.5, 1]) expect(thinkTime(b.elo, 1, r)).toBeGreaterThanOrEqual(750);
  });
  it('Elo croissant et identifiants uniques', () => {
    expect(BOTS.map((b) => b.elo)).toEqual([...BOTS.map((b) => b.elo)].sort((a, b) => a - b));
    expect(new Set(BOTS.map((b) => b.id)).size).toBe(BOTS.length);
  });
});
