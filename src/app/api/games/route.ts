import { checkAccessSlow, ensureSchema, handle, json, maxGames, num, q, readJson, validateAnalysis, validateGame } from '@/lib/server/db';

// GET /api/games?limit=50&offset=0 : liste (sans les coups ni l'analyse détaillée).
export function GET(request: Request) {
  return handle(async () => {
    await checkAccessSlow(request);
    await ensureSchema();
    const u = new URL(request.url);
    const limit = Math.min(200, Math.max(1, parseInt(u.searchParams.get('limit') || '50', 10) || 50));
    const offset = Math.max(0, parseInt(u.searchParams.get('offset') || '0', 10) || 0);
    const games = await q(
      `SELECT id, created_at, source, white, black, player_color, level, result, termination, opening,
              ply_count, acc_w, acc_b, depth, (analysis IS NOT NULL) AS analyzed,
              CASE WHEN analysis IS NULL THEN NULL ELSE analysis->'counts' END AS counts
         FROM games ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset],
    );
    return json({ games });
  });
}

// POST /api/games : enregistre une partie ; garde au plus MAX_GAMES parties (les plus anciennes partent).
export function POST(request: Request) {
  return handle(async () => {
    await checkAccessSlow(request);
    await ensureSchema();
    const b = await readJson(request);
    const g = validateGame(b);
    const analysis = b.analysis === undefined ? null : validateAnalysis(b.analysis, g.moves.length);
    const [row] = await q<{ id: string }>(
      `INSERT INTO games (source, white, black, player_color, level, result, termination, opening, start_fen, pgn, moves, ply_count, analysis, acc_w, acc_b, depth)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13::jsonb,$14,$15,$16) RETURNING id`,
      [g.source, g.white, g.black, g.player_color, g.level, g.result, g.termination, g.opening, g.start_fen, g.pgn,
       JSON.stringify(g.moves), g.moves.length, analysis ? JSON.stringify(analysis) : null, num(b.acc_w), num(b.acc_b), num(b.depth)],
    );
    await q(`DELETE FROM games WHERE id IN (SELECT id FROM games ORDER BY created_at DESC OFFSET $1)`, [maxGames()]);
    return json({ id: row.id }, 201);
  });
}
