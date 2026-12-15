import { neon } from '@neondatabase/serverless';
import { timingSafeEqual } from 'node:crypto';

export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }

let query = null;
/** Pour les tests : remplace le client Neon par une fonction (text, params) => rows. */
export function setQuery(fn) { query = fn; schemaReady = null; }
export function q(text, params = []) {
  if (!query) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new HttpError(503, 'Base de données non configurée : ajoute Neon au projet Vercel (variable DATABASE_URL).');
    const sql = neon(url);
    query = (t, p) => sql.query(t, p);
  }
  return query(text, params);
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS games (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    source text NOT NULL DEFAULT 'jouer', white text NOT NULL, black text NOT NULL,
    player_color char(1) CHECK (player_color IN ('w','b')), level text,
    result text NOT NULL DEFAULT '*' CHECK (result IN ('1-0','0-1','1/2-1/2','*')), termination text, opening text,
    start_fen text NOT NULL, pgn text NOT NULL CHECK (length(pgn) <= 20000), moves jsonb NOT NULL,
    ply_count integer NOT NULL CHECK (ply_count BETWEEN 1 AND 600),
    analysis jsonb, acc_w real, acc_b real, depth integer)`,
  `CREATE INDEX IF NOT EXISTS games_created_at_idx ON games (created_at DESC)`
];
let schemaReady = null;
export function ensureSchema() {
  // En production, le rôle de l'app n'a pas le droit CREATE : on ne crée la table que si elle manque.
  return schemaReady ??= (async () => {
    const [r] = await q(`SELECT to_regclass('public.games') IS NOT NULL AS ok`);
    if (!r || !r.ok) for (const s of SCHEMA) await q(s);
  })().catch(e => { schemaReady = null; throw e; });
}

export const MAX_GAMES = () => Math.max(50, parseInt(process.env.MAX_GAMES || '200', 10) || 200);

/** Vérifie le code d'accès (en-tête x-access-code) si ACCESS_CODE est défini. */
export function checkAccess(request) {
  const want = process.env.ACCESS_CODE || '';
  if (!want) return;
  const got = request.headers.get('x-access-code') || '';
  const a = Buffer.from(got), b = Buffer.from(want);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new HttpError(401, 'Code d\'accès invalide.');
}
/** Ralentit les mauvais codes pour décourager les essais en rafale. */
export async function checkAccessSlow(request) {
  try { checkAccess(request); } catch (e) { await new Promise(r => setTimeout(r, 600)); throw e; }
}

export const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

export async function handle(fn) {
  try { return await fn(); }
  catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Erreur interne du serveur.' }, 500);
  }
}

export async function readJson(request, maxBytes = 1_000_000) {
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, 'Requête trop volumineuse.');
  try { return JSON.parse(text); } catch { throw new HttpError(400, 'JSON invalide.'); }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function idFrom(request) {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!UUID.test(id)) throw new HttpError(400, 'Identifiant de partie invalide.');
  return id;
}

const str = (v, max, def = null) => v == null || v === '' ? def : String(v).slice(0, max);
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : null;
const FEN = /^[1-8pnbrqkPNBRQK/]{15,71} [wb] (-|[KQkq]{1,4}) (-|[a-h][36]) \d{1,3} \d{1,4}$/;
const SAN = /^([NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](=[NBRQ])?|O-O(-O)?)[+#]?$/;
const UCI = /^[a-h][1-8][a-h][1-8][nbrq]?$/;

export function validateGame(b) {
  if (!b || typeof b !== 'object') throw new HttpError(400, 'Partie manquante.');
  if (!Array.isArray(b.moves) || b.moves.length === 0 || b.moves.length > 600) throw new HttpError(400, 'La liste des coups est vide ou trop longue.');
  const moves = b.moves.map(m => {
    if (!m || !SAN.test(m.san || '') || !UCI.test(m.uci || '')) throw new HttpError(400, 'Coup illisible dans la partie.');
    return { san: m.san, uci: m.uci };
  });
  const start_fen = str(b.start_fen, 100);
  if (!start_fen || !FEN.test(start_fen)) throw new HttpError(400, 'Position de départ invalide.');
  const pgn = str(b.pgn, 20000);
  if (!pgn) throw new HttpError(400, 'PGN manquant.');
  return {
    source: ['jouer', 'import'].includes(b.source) ? b.source : 'jouer',
    white: str(b.white, 60, 'Blancs'), black: str(b.black, 60, 'Noirs'),
    player_color: ['w', 'b'].includes(b.player_color) ? b.player_color : null,
    level: str(b.level, 30), result: ['1-0', '0-1', '1/2-1/2', '*'].includes(b.result) ? b.result : '*',
    termination: str(b.termination, 30), opening: str(b.opening, 120), start_fen, pgn, moves
  };
}

export function validateAnalysis(a, plyCount) {
  if (a === null) return null;
  if (!a || typeof a !== 'object' || !Array.isArray(a.plies) || !Array.isArray(a.evals)) throw new HttpError(400, 'Analyse invalide.');
  if (a.plies.length !== plyCount || a.evals.length !== plyCount + 1) throw new HttpError(400, 'L\'analyse ne correspond pas aux coups de la partie.');
  if (JSON.stringify(a).length > 800_000) throw new HttpError(413, 'Analyse trop volumineuse.');
  const K = new Set(['brill', 'great', 'best', 'exc', 'good', 'book', 'inac', 'mist', 'miss', 'blun']);
  const fin = v => typeof v === 'number' && Number.isFinite(v);
  if (!a.evals.every(v => fin(v) && Math.abs(v) <= 10000)) throw new HttpError(400, 'Évaluations invalides dans l\'analyse.');
  const plies = a.plies.map(p => {
    if (!p || !K.has(p.k) || !fin(p.loss)) throw new HttpError(400, 'Note de coup invalide dans l\'analyse.');
    const pv = Array.isArray(p.pv) ? p.pv.filter(u => UCI.test(u)).slice(0, 10) : [];
    return { k: p.k, loss: p.loss, best: UCI.test(p.best || '') ? p.best : null, bestSan: SAN.test(p.bestSan || '') ? p.bestSan : null, pv };
  });
  const acc = { w: fin(a.acc?.w) ? a.acc.w : null, b: fin(a.acc?.b) ? a.acc.b : null };
  const counts = { w: {}, b: {} };
  for (const c of ['w', 'b']) for (const [k, n] of Object.entries(a.counts?.[c] || {})) if (K.has(k) && Number.isInteger(n)) counts[c][k] = n;
  return { v: 1, depth: fin(a.depth) ? a.depth : null, engine: String(a.engine || '').slice(0, 40), evals: a.evals, plies, acc, counts, at: String(a.at || '').slice(0, 40) };
}
export { num };
