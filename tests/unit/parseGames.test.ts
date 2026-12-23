import { describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import { commonPlayer, frenchToSan, gameFromMoves, parseGames, splitPgn } from '@/lib/importGames';
import { moveNumber, START_FEN } from '@/lib/chess';
import { validateGame } from '@/lib/server/db';

vi.mock('server-only', () => ({}));

const A = '[White "Henri"]\n[Black "Rival"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0';
const B = '[White "Autre"]\n[Black "henri"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1';
const FEN_B = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3';
const sans = (t: string) => {
  const r = parseGames(t, null);
  if (r.kind !== 'games') throw new Error(JSON.stringify(r));
  return r.games[0].moves.map((m) => m.san);
};

describe('lecture du texte collé', () => {
  it('un PGN, couleur choisie', () => {
    const r = parseGames(A, 'b');
    expect(r).toMatchObject({ kind: 'games', skipped: 0, games: [{ white: 'Henri', player_color: 'b', result: '1-0' }] });
  });
  it('plusieurs PGN : la couleur suit le joueur commun, les parties illisibles sont comptées', () => {
    const r = parseGames(`${A}\r\n\r\n${B}\n\n[White "x"]\n[Black "y"]\n\n1. e4 e4`, 'w');
    if (r.kind !== 'games') throw new Error('attendu');
    expect(r.games).toHaveLength(2);
    expect(r.skipped).toBe(1);
    expect(splitPgn(`${A}\n${B}`)).toHaveLength(2);
    expect(parseGames(`${A}\n\n${B}`, null)).toMatchObject({ games: [{ player_color: 'w' }, { player_color: 'b' }] });
    expect(commonPlayer([{ white: 'a', black: 'b' }, { white: 'b', black: 'a' }])).toBeNull();
    expect(commonPlayer([{ white: 'Blancs', black: 'Noirs' }, { white: 'Blancs', black: 'Noirs' }])).toBeNull();
  });
  it('sans en-tête : noms par défaut, résultat déduit du mat', () => {
    expect(parseGames('1. f3 e5 2. g4 Qh4#', null)).toMatchObject({ games: [{ white: 'Blancs', black: 'Noirs', result: '0-1' }] });
  });
  it('un commentaire d\'horloge en début de ligne ne coupe pas la partie', () => {
    expect(splitPgn('[White "a"]\n\n1. e4 {\n[%clk 0:01:00]} e5')).toHaveLength(1);
  });
  it('notation française', () => {
    expect(sans('1. e4 e5 2. Cf3 Cc6 3. Fc4 Fc5 4. O-O Cf6 5. Te1 O-O')).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O', 'Nf6', 'Re1', 'O-O']);
    expect(frenchToSan('1. Rxe2 Dh5+ 2. e8=D exd1=C+')).toBe('1. Kxe2 Qh5+ 2. e8=Q exd1=N+');
  });
  it('FEN suivie de coups, Noirs au trait', () => {
    const r = parseGames(`${FEN_B}\n3... Nd4 4. Qxf7#`, null);
    if (r.kind !== 'games') throw new Error('attendu');
    expect(r.games[0]).toMatchObject({ start_fen: FEN_B });
    expect(r.games[0].moves.map((m) => m.san)).toEqual(['Nd4', 'Qxf7#']);
    // La partie relue depuis son PGN enregistré et validée par le serveur est la même.
    const c = new Chess();
    c.loadPgn(r.games[0].pgn);
    expect(c.history()).toEqual(['Nd4', 'Qxf7#']);
    expect(() => validateGame(r.games[0] as unknown as Record<string, unknown>)).not.toThrow();
  });
  it('FEN sans compteurs, coups sur la même ligne', () => {
    expect(sans('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 1. e4 e5')).toEqual(['e4', 'e5']);
    expect(sans(`${START_FEN} 1. e4 e5`)).toEqual(['e4', 'e5']);
  });
  it('une FEN par ligne : les coups sont retrouvés', () => {
    const c = new Chess();
    const fens = [c.fen(), ...['e4', 'd5', 'exd5', 'Nf6', 'c4', 'e5', 'dxe6'].map((s) => (c.move(s), c.fen()))];
    expect(sans(fens.join('\n'))).toEqual(['e4', 'd5', 'exd5', 'Nf6', 'c4', 'e5', 'dxe6']);
    const hole = parseGames([fens[0], fens[1], fens[4]].join('\n'), null);
    expect(hole).toMatchObject({ kind: 'error', error: expect.stringContaining('position 2 à la position 3') });
  });
  it('FEN seule, FEN impossible, texte illisible', () => {
    expect(parseGames(FEN_B, null)).toEqual({ kind: 'position', fen: FEN_B });
    expect(parseGames('8/8/8/8/8/8/8/8 w - - 0 1', null)).toMatchObject({ kind: 'error', error: expect.stringContaining('impossible') });
    expect(parseGames(`${FEN_B}\n3... Qh2`, null)).toMatchObject({ kind: 'error', error: expect.stringContaining('La FEN est bonne') });
    expect(parseGames('bonjour', null).kind).toBe('error');
    expect(parseGames('  ', null).kind).toBe('error');
  });
});

describe('partie depuis l\'échiquier d\'analyse', () => {
  it('résultat déduit de la position finale, PGN rejouable', () => {
    const g = gameFromMoves(FEN_B, ['Nd4', 'Qxf7#']);
    expect(g).toMatchObject({ result: '1-0', white: 'Blancs', player_color: null });
    const c = new Chess();
    c.loadPgn(g.pgn);
    expect(c.history()).toEqual(['Nd4', 'Qxf7#']);
    expect(gameFromMoves(START_FEN, ['e4']).result).toBe('*');
  });
  it('numéro des coups', () => {
    expect([0, 1, 2].map((i) => moveNumber(START_FEN, i))).toEqual(['1.', '1…', '2.']);
    expect([0, 1, 2].map((i) => moveNumber(FEN_B, i))).toEqual(['3…', '4.', '4…']);
  });
});
