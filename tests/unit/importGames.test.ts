import { describe, expect, it } from 'vitest';
import { clampMax, dedupKey, detectColor, fromChessCom, fromLichess, isImportSite, isValidUsername, parseLichessNdjson, pgnToGame } from '@/lib/importGames';

const PGN_CC = `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.12.10"]
[White "Henri_75"]
[Black "Rival"]
[Result "1-0"]
[Link "https://www.chess.com/game/live/123"]

1. e4 {[%clk 0:09:58]} e5 {[%clk 0:09:57]} 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0`;

const PGN_LI = `[Event "Rated blitz game"]
[Site "https://lichess.org/abcd1234"]
[White "Someone"]
[Black "henri_75"]
[Result "0-1"]

1. f3 e5 2. g4 Qh4# 0-1`;

describe('import direct : validation', () => {
  it('pseudo', () => {
    expect(isValidUsername('Henri_75')).toBe(true);
    expect(isValidUsername('a-b')).toBe(true);
    expect(isValidUsername('a')).toBe(false);
    expect(isValidUsername('x'.repeat(31))).toBe(false);
    expect(isValidUsername('../etc')).toBe(false);
    expect(isValidUsername('henri 75')).toBe(false);
    expect(isValidUsername('héloïse')).toBe(false);
    expect(isValidUsername(null)).toBe(false);
  });
  it('site et nombre de parties', () => {
    expect(isImportSite('chesscom')).toBe(true);
    expect(isImportSite('lichess')).toBe(true);
    expect(isImportSite('chess24')).toBe(false);
    expect(clampMax(null)).toBe(10);
    expect(clampMax('abc')).toBe(10);
    expect(clampMax('0')).toBe(10);
    expect(clampMax('5')).toBe(5);
    expect(clampMax('500')).toBe(30);
  });
  it('couleur par pseudo, sans tenir compte de la casse', () => {
    expect(detectColor('HENRI_75', 'henri_75', 'x')).toBe('w');
    expect(detectColor('henri_75', 'x', 'Henri_75')).toBe('b');
    expect(detectColor('henri_75', 'x', 'y')).toBeNull();
  });
});

describe('import direct : formats', () => {
  it('archive chess.com vers format compact, variantes ignorées', () => {
    const json = {
      games: [
        { url: 'https://www.chess.com/game/live/123', pgn: PGN_CC, time_class: 'blitz', end_time: 1765366800, rules: 'chess', white: { username: 'Henri_75', result: 'win' }, black: { username: 'Rival', result: 'checkmated' } },
        { url: 'https://www.chess.com/game/live/124', pgn: PGN_CC, time_class: 'blitz', end_time: 1765366900, rules: 'chess960', white: { username: 'Henri_75' }, black: { username: 'Rival' } },
        { url: 'https://www.chess.com/game/live/125', time_class: 'blitz', rules: 'chess' },
      ],
    };
    const out = fromChessCom(json, 'henri_75');
    expect(out).toHaveLength(1);
    expect(out[0]).toEqual({
      id: 'https://www.chess.com/game/live/123', site: 'chesscom', white: 'Henri_75', black: 'Rival', result: '1-0',
      date: new Date(1765366800 * 1000).toISOString(), timeClass: 'blitz', pgn: PGN_CC, playerColor: 'w',
    });
    expect(fromChessCom({}, 'x')).toEqual([]);
    expect(fromChessCom(null, 'x')).toEqual([]);
  });
  it('résultat chess.com déduit des joueurs si le PGN ne le donne pas', () => {
    const pgn = '[White "a"]\n[Black "b"]\n\n1. e4 e5';
    const [g] = fromChessCom({ games: [{ url: 'u', pgn, white: { username: 'a', result: 'agreed' }, black: { username: 'b', result: 'agreed' } }] }, 'b');
    expect(g.result).toBe('1/2-1/2');
    expect(g.playerColor).toBe('b');
  });
  it('NDJSON Lichess vers format compact', () => {
    const lines = [
      { id: 'abcd1234', variant: 'standard', speed: 'blitz', createdAt: 1765366000000, lastMoveAt: 1765366800000, status: 'mate', winner: 'black', players: { white: { user: { name: 'Someone', id: 'someone' } }, black: { user: { name: 'Henri_75', id: 'henri_75' } } }, pgn: PGN_LI },
      { id: 'zzzz9999', variant: 'chess960', speed: 'blitz', players: {}, pgn: PGN_LI },
      { id: 'ai000001', variant: 'standard', speed: 'rapid', lastMoveAt: 1765366800000, status: 'resign', winner: 'white', players: { white: { user: { name: 'henri_75' } }, black: { aiLevel: 3 } }, pgn: '[White "henri_75"]\n\n1. e4 e5' },
    ];
    const text = lines.map((l) => JSON.stringify(l)).join('\n') + '\n{pas du json\n';
    const out = parseLichessNdjson(text, 'henri_75');
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({
      id: 'https://lichess.org/abcd1234', site: 'lichess', white: 'Someone', black: 'Henri_75', result: '0-1',
      date: new Date(1765366800000).toISOString(), timeClass: 'blitz', pgn: PGN_LI, playerColor: 'b',
    });
    expect(out[1]).toMatchObject({ black: 'Stockfish niveau 3', result: '1-0', playerColor: 'w' });
    expect(fromLichess({ id: 'x' }, 'u')).toBeNull();
  });
});

describe('import direct : PGN vers partie', () => {
  it('même conversion que le collage, couleur imposée', () => {
    const r = pgnToGame(PGN_CC, 'w');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.game).toMatchObject({ source: 'import', white: 'Henri_75', black: 'Rival', player_color: 'w', result: '1-0', level: null });
    expect(r.game.moves).toHaveLength(7);
    expect(r.game.moves[6]).toEqual({ san: 'Qxf7#', uci: 'h5f7' });
    expect(r.game.pgn).not.toContain('%clk');
  });
  it('PGN illisible ou vide', () => {
    expect(pgnToGame('1. e4 e5 2. Ke3 Kxx9', null).ok).toBe(false);
    const empty = pgnToGame('[White "a"]\n[Black "b"]\n\n*', null);
    expect(empty.ok).toBe(false);
  });
  it('clé de doublon insensible à la casse', () => {
    expect(dedupKey({ white: 'Henri_75', black: 'Rival', result: '1-0', ply_count: 7 })).toBe(dedupKey({ white: 'henri_75', black: 'RIVAL', result: '1-0', ply_count: 7 }));
    expect(dedupKey({ white: 'a', black: 'b', result: '1-0', ply_count: 7 })).not.toBe(dedupKey({ white: 'a', black: 'b', result: '1-0', ply_count: 8 }));
  });
});
