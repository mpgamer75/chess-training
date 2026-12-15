// Teste les fonctions /api contre un vrai Postgres en mémoire (PGlite), sans Neon ni Vercel.
import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { setQuery } from '../lib/db.js';
import * as health from '../api/health.js';
import * as games from '../api/games.js';
import * as game from '../api/game.js';

const pg = new PGlite();
setQuery(async (t, p) => (await pg.query(t, p)).rows);
process.env.ACCESS_CODE = 'secret';
process.env.MAX_GAMES = '50';
const H = { 'content-type': 'application/json', 'x-access-code': 'secret' };
const req = (path, opt = {}) => new Request('http://x' + path, { headers: H, ...opt });
const body = r => r.json();

const g = {
  source: 'jouer', white: 'Toi', black: 'Stockfish (Club)', player_color: 'w', level: 'Club', result: '1-0', termination: 'mat',
  opening: 'Coup du berger', start_fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', pgn: '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0',
  moves: [['e4','e2e4'],['e5','e7e5'],['Bc4','f1c4'],['Nc6','b8c6'],['Qh5','d1h5'],['Nf6','g8f6'],['Qxf7#','h5f7']].map(([san,uci])=>({san,uci}))
};

let r = await health.GET(req('/api/health')); let j = await body(r);
assert.equal(j.db, true); assert.equal(j.needsCode, true); assert.equal(j.maxGames, 50);

r = await games.GET(new Request('http://x/api/games')); assert.equal(r.status, 401, 'sans code => 401');
r = await games.POST(req('/api/games', { method: 'POST', body: JSON.stringify({ ...g, moves: [] }) })); assert.equal(r.status, 400);
r = await games.POST(req('/api/games', { method: 'POST', body: JSON.stringify({ ...g, start_fen: "x'; DROP TABLE games;--" }) })); assert.equal(r.status, 400);

r = await games.POST(req('/api/games', { method: 'POST', body: JSON.stringify(g) })); assert.equal(r.status, 201);
const { id } = await body(r);

const analysis = { v: 1, depth: 14, evals: [20, 30, 25, 40, 35, 60, -900, 10000], plies: g.moves.map(() => ({ k: 'best', loss: 0 })), acc: { w: 100, b: 40 }, counts: { w: { best: 4 }, b: { best: 3 } } };
r = await game.PUT(req('/api/game?id=' + id, { method: 'PUT', body: JSON.stringify({ analysis: { ...analysis, plies: [] } }) })); assert.equal(r.status, 400, 'analyse incohérente refusée');
r = await game.PUT(req('/api/game?id=' + id, { method: 'PUT', body: JSON.stringify({ analysis, acc_w: 100, acc_b: 40, depth: 14 }) })); assert.equal(r.status, 200);

r = await game.GET(req('/api/game?id=' + id)); j = await body(r);
assert.equal(j.game.analysis.depth, 14); assert.equal(j.game.moves.length, 7); assert.equal(j.game.acc_w, 100);

for (let i = 0; i < 55; i++) await games.POST(req('/api/games', { method: 'POST', body: JSON.stringify(g) }));
r = await games.GET(req('/api/games?limit=200')); j = await body(r);
assert.equal(j.games.length, 50, 'on garde MAX_GAMES parties'); assert.ok(!('moves' in j.games[0]));

r = await game.GET(req('/api/game?id=not-a-uuid')); assert.equal(r.status, 400);
r = await game.DELETE(req('/api/game?id=' + j.games[0].id, { method: 'DELETE' })); assert.equal(r.status, 200);
r = await games.GET(req('/api/games?limit=200')); assert.equal((await body(r)).games.length, 49);
console.log('API : tous les tests passent');
