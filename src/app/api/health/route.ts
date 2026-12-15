import { ensureSchema, json, maxGames, q } from '@/lib/server/db';

// GET /api/health : la base répond-elle, faut-il un code d'accès ?
export async function GET() {
  const needsCode = !!process.env.ACCESS_CODE;
  try {
    await ensureSchema();
    await q('SELECT 1');
    return json({ ok: true, db: true, needsCode, maxGames: maxGames() });
  } catch {
    // Le détail de l'erreur reste dans les journaux du serveur.
    return json({ ok: true, db: false, needsCode });
  }
}
