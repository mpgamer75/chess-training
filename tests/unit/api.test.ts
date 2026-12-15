// Teste les routes /api contre un vrai Postgres en mémoire (PGlite), sans Neon ni Vercel.
import { describe, expect, it, beforeAll, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { PGlite } from '@electric-sql/pglite';
import { setQuery } from '@/lib/server/db';
import * as health from '@/app/api/health/route';
import * as games from '@/app/api/games/route';
import * as game from '@/app/api/games/[id]/route';
import { buildCsp } from '@/proxy';

const H = { 'content-type': 'application/json', 'x-access-code': 'secret' };
const req = (path: string, opt: RequestInit = {}) => new Request('http://x' + path, { headers: H, ...opt });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const g = {
  source: 'jouer', white: 'Toi', black: 'Mathis (1000)', player_color: 'w', level: 'Bot 1000', result: '1-0', termination: 'mat',
  opening: 'Coup du berger', start_fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', pgn: '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0',
  moves: [['e4', 'e2e4'], ['e5', 'e7e5'], ['Bc4', 'f1c4'], ['Nc6', 'b8c6'], ['Qh5', 'd1h5'], ['Nf6', 'g8f6'], ['Qxf7#', 'h5f7']].map(([san, uci]) => ({ san, uci })),
};

describe('API parties', () => {
  beforeAll(async () => {
    const pg = new PGlite();
    setQuery(async (t, p) => (await pg.query(t, p as unknown[])).rows as Record<string, unknown>[]);
    process.env.ACCESS_CODE = 'secret';
    process.env.MAX_GAMES = '50';
  });

  it('cycle complet, validation et purge', async () => {
    let r = await health.GET();
    let j = await r.json();
    expect(j).toMatchObject({ db: true, needsCode: true, maxGames: 50 });

    r = await games.GET(new Request('http://x/api/games'));
    expect(r.status).toBe(401);
    r = await games.POST(req('/api/games', { method: 'POST', body: JSON.stringify({ ...g, moves: [] }) }));
    expect(r.status).toBe(400);
    r = await games.POST(req('/api/games', { method: 'POST', body: JSON.stringify({ ...g, start_fen: "x'; DROP TABLE games;--" }) }));
    expect(r.status).toBe(400);

    r = await games.POST(req('/api/games', { method: 'POST', body: JSON.stringify(g) }));
    expect(r.status).toBe(201);
    const { id } = await r.json();

    const analysis = { v: 1, depth: 14, evals: [20, 30, 25, 40, 35, 60, -900, 10000], plies: g.moves.map(() => ({ k: 'best', loss: 0 })), acc: { w: 100, b: 40 }, counts: { w: { best: 4 }, b: { best: 3 } } };
    r = await game.PUT(req('/api/games/' + id, { method: 'PUT', body: JSON.stringify({ analysis: { ...analysis, plies: [] } }) }), ctx(id));
    expect(r.status).toBe(400);
    r = await game.PUT(req('/api/games/' + id, { method: 'PUT', body: JSON.stringify({ analysis: { ...analysis, plies: g.moves.map(() => ({ k: '<script>', loss: 0 })) } }) }), ctx(id));
    expect(r.status).toBe(400);
    r = await game.PUT(req('/api/games/' + id, { method: 'PUT', body: JSON.stringify({ analysis, acc_w: 100, acc_b: 40, depth: 14 }) }), ctx(id));
    expect(r.status).toBe(200);

    r = await game.GET(req('/api/games/' + id), ctx(id));
    j = await r.json();
    expect(j.game.analysis.depth).toBe(14);
    expect(j.game.moves).toHaveLength(7);
    expect(j.game.acc_w).toBe(100);

    for (let i = 0; i < 55; i++) await games.POST(req('/api/games', { method: 'POST', body: JSON.stringify(g) }));
    r = await games.GET(req('/api/games?limit=200'));
    j = await r.json();
    expect(j.games).toHaveLength(50);
    expect('moves' in j.games[0]).toBe(false);

    r = await game.GET(req('/api/games/not-a-uuid'), ctx('not-a-uuid'));
    expect(r.status).toBe(400);
    r = await game.DELETE(req('/api/games/' + j.games[0].id, { method: 'DELETE' }), ctx(j.games[0].id));
    expect(r.status).toBe(200);
    r = await games.GET(req('/api/games?limit=200'));
    expect((await r.json()).games).toHaveLength(49);
  });

  it('mauvais code : 401 après un délai', async () => {
    const t = Date.now();
    const r = await games.GET(new Request('http://x/api/games', { headers: { 'x-access-code': 'nope!!' } }));
    expect(r.status).toBe(401);
    expect(Date.now() - t).toBeGreaterThanOrEqual(550);
  });
});

describe('CSP', () => {
  it('nonce, wasm, worker same-origin, pas de unsafe-inline pour les scripts', () => {
    const c = buildCsp('abc', false);
    expect(c).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic' 'wasm-unsafe-eval'");
    expect(c).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(c).not.toMatch(/script-src[^;]*'unsafe-eval'/);
    expect(c).toContain("worker-src 'self'");
    expect(c).toContain("frame-ancestors 'none'");
    expect(c).toContain("object-src 'none'");
  });
});
