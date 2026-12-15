import { q, ensureSchema, json, MAX_GAMES } from '../lib/db.js';

// GET /api/health : indique au client si la base répond et si un code d'accès est demandé.
export async function GET() {
  const needsCode = !!process.env.ACCESS_CODE;
  try {
    await ensureSchema();
    await q('SELECT 1');
    return json({ ok: true, db: true, needsCode, maxGames: MAX_GAMES() });
  } catch (e) {
    return json({ ok: true, db: false, needsCode, error: e.message }, 200);
  }
}
