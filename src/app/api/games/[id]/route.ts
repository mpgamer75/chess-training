import { checkAccessSlow, checkId, ensureSchema, handle, HttpError, json, num, q, readJson, validateAnalysis, validateGame } from '@/lib/server/db';

type Ctx = { params: Promise<{ id: string }> };

// GET /api/games/:id : partie complète avec son analyse.
export function GET(request: Request, { params }: Ctx) {
  return handle(async () => {
    await checkAccessSlow(request);
    await ensureSchema();
    const id = checkId((await params).id);
    const [game] = await q('SELECT * FROM games WHERE id = $1', [id]);
    if (!game) throw new HttpError(404, 'Partie introuvable.');
    return json({ game });
  });
}

// PUT /api/games/:id : met à jour l'analyse, et/ou les coups d'une partie.
export function PUT(request: Request, { params }: Ctx) {
  return handle(async () => {
    await checkAccessSlow(request);
    await ensureSchema();
    const id = checkId((await params).id);
    const b = await readJson(request);
    const [cur] = await q<{ ply_count: number; start_fen: string; source: string; white: string; black: string }>(
      'SELECT ply_count, start_fen, source, white, black FROM games WHERE id = $1', [id]);
    if (!cur) throw new HttpError(404, 'Partie introuvable.');
    let plyCount = cur.ply_count;
    if (b.moves !== undefined) {
      const g = validateGame({ ...cur, ...b, start_fen: cur.start_fen });
      plyCount = g.moves.length;
      await q(`UPDATE games SET moves = $2::jsonb, pgn = $3, result = $4, termination = $5, ply_count = $6, analysis = NULL,
                 acc_w = NULL, acc_b = NULL, depth = NULL, updated_at = now() WHERE id = $1`,
        [id, JSON.stringify(g.moves), g.pgn, g.result, g.termination, plyCount]);
    }
    if (b.analysis !== undefined) {
      const a = validateAnalysis(b.analysis, plyCount);
      await q(`UPDATE games SET analysis = $2::jsonb, acc_w = $3, acc_b = $4, depth = $5, updated_at = now() WHERE id = $1`,
        [id, a ? JSON.stringify(a) : null, num(b.acc_w), num(b.acc_b), num(b.depth)]);
    }
    return json({ ok: true });
  });
}

// DELETE /api/games/:id
export function DELETE(request: Request, { params }: Ctx) {
  return handle(async () => {
    await checkAccessSlow(request);
    await ensureSchema();
    const id = checkId((await params).id);
    await q('DELETE FROM games WHERE id = $1', [id]);
    return json({ ok: true });
  });
}
