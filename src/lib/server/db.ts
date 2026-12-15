import 'server-only';
// Accès Neon. Requêtes toujours paramétrées ($1…). La fonction de requête est injectable (PGlite dans les tests).
import { neon } from '@neondatabase/serverless';
import { timingSafeEqual } from 'node:crypto';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type QueryFn = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
let query: QueryFn | null = null;
let schemaReady: Promise<void> | null = null;

/** Pour les tests : remplace le client Neon. */
export function setQuery(fn: QueryFn | null) {
  query = fn;
  schemaReady = null;
}

export function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  if (!query) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new HttpError(503, 'Base de données non configurée : ajoute Neon au projet Vercel (variable DATABASE_URL).');
    const sql = neon(url);
    query = (t, p) => sql.query(t, p ?? []) as Promise<Record<string, unknown>[]>;
  }
  return query(text, params) as Promise<T[]>;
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
  `CREATE INDEX IF NOT EXISTS games_created_at_idx ON games (created_at DESC)`,
];

/** Crée la table seulement si elle manque : le rôle de production (chess_app) n'a pas le droit CREATE. */
export function ensureSchema(): Promise<void> {
  schemaReady ??= (async () => {
    const [r] = await q<{ ok: boolean }>(`SELECT to_regclass('public.games') IS NOT NULL AS ok`);
    if (!r || !r.ok) for (const s of SCHEMA) await q(s);
  })().catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

export const maxGames = () => Math.max(50, parseInt(process.env.MAX_GAMES || '200', 10) || 200);

/** Vérifie l'en-tête x-access-code si ACCESS_CODE est défini (comparaison à temps constant). */
export function checkAccess(request: Request) {
  const want = process.env.ACCESS_CODE || '';
  if (!want) return;
  const got = request.headers.get('x-access-code') || '';
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new HttpError(401, "Code d'accès invalide.");
}
/** Ralentit les mauvais codes pour décourager les essais en rafale. */
export async function checkAccessSlow(request: Request) {
  try {
    checkAccess(request);
  } catch (e) {
    await new Promise((r) => setTimeout(r, 600));
    throw e;
  }
}

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Erreur interne du serveur.' }, 500);
  }
}

export async function readJson(request: Request, maxBytes = 1_000_000): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, 'Requête trop volumineuse.');
  try {
    const v = JSON.parse(text);
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error();
    return v;
  } catch {
    throw new HttpError(400, 'JSON invalide.');
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function checkId(id: string) {
  if (!UUID.test(id)) throw new HttpError(400, 'Identifiant de partie invalide.');
  return id;
}

const str = (v: unknown, max: number, def: string | null = null) => (v == null || v === '' ? def : String(v).slice(0, max));
export const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const FEN = /^[1-8pnbrqkPNBRQK/]{15,71} [wb] (-|[KQkq]{1,4}) (-|[a-h][36]) \d{1,3} \d{1,4}$/;
const SAN = /^([NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](=[NBRQ])?|O-O(-O)?)[+#]?$/;
const UCI = /^[a-h][1-8][a-h][1-8][nbrq]?$/;

export interface GameInput {
  source: 'jouer' | 'import';
  white: string;
  black: string;
  player_color: 'w' | 'b' | null;
  level: string | null;
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  termination: string | null;
  opening: string | null;
  start_fen: string;
  pgn: string;
  moves: { san: string; uci: string }[];
}

export function validateGame(b: Record<string, unknown>): GameInput {
  if (!b || typeof b !== 'object') throw new HttpError(400, 'Partie manquante.');
  const raw = b.moves;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 600) throw new HttpError(400, 'La liste des coups est vide ou trop longue.');
  const moves = raw.map((m) => {
    const o = (m ?? {}) as { san?: unknown; uci?: unknown };
    if (typeof o.san !== 'string' || typeof o.uci !== 'string' || !SAN.test(o.san) || !UCI.test(o.uci)) throw new HttpError(400, 'Coup illisible dans la partie.');
    return { san: o.san, uci: o.uci };
  });
  const start_fen = str(b.start_fen, 100);
  if (!start_fen || !FEN.test(start_fen)) throw new HttpError(400, 'Position de départ invalide.');
  const pgn = str(b.pgn, 20000);
  if (!pgn) throw new HttpError(400, 'PGN manquant.');
  const results = ['1-0', '0-1', '1/2-1/2', '*'] as const;
  return {
    source: b.source === 'import' ? 'import' : 'jouer',
    white: str(b.white, 60, 'Blancs')!,
    black: str(b.black, 60, 'Noirs')!,
    player_color: b.player_color === 'w' || b.player_color === 'b' ? b.player_color : null,
    level: str(b.level, 30),
    result: results.includes(b.result as (typeof results)[number]) ? (b.result as GameInput['result']) : '*',
    termination: str(b.termination, 30),
    opening: str(b.opening, 120),
    start_fen,
    pgn,
    moves,
  };
}

const GRADES = new Set(['brill', 'great', 'best', 'exc', 'good', 'book', 'inac', 'mist', 'miss', 'blun']);

/** Revalide et réécrit une analyse champ par champ : rien d'inattendu n'entre en base. */
export function validateAnalysis(a: unknown, plyCount: number) {
  if (a === null) return null;
  const o = a as Record<string, unknown> & { plies?: unknown; evals?: unknown; acc?: { w?: unknown; b?: unknown }; counts?: Record<string, Record<string, unknown>> };
  if (!o || typeof o !== 'object' || !Array.isArray(o.plies) || !Array.isArray(o.evals)) throw new HttpError(400, 'Analyse invalide.');
  if (o.plies.length !== plyCount || o.evals.length !== plyCount + 1) throw new HttpError(400, "L'analyse ne correspond pas aux coups de la partie.");
  if (JSON.stringify(a).length > 800_000) throw new HttpError(413, 'Analyse trop volumineuse.');
  const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (!o.evals.every((v) => fin(v) && Math.abs(v) <= 10000)) throw new HttpError(400, "Évaluations invalides dans l'analyse.");
  const plies = o.plies.map((p) => {
    const x = (p ?? {}) as Record<string, unknown>;
    if (typeof x.k !== 'string' || !GRADES.has(x.k) || !fin(x.loss)) throw new HttpError(400, "Note de coup invalide dans l'analyse.");
    const pv = Array.isArray(x.pv) ? x.pv.filter((u): u is string => typeof u === 'string' && UCI.test(u)).slice(0, 10) : [];
    return {
      k: x.k,
      loss: x.loss,
      best: typeof x.best === 'string' && UCI.test(x.best) ? x.best : null,
      bestSan: typeof x.bestSan === 'string' && SAN.test(x.bestSan) ? x.bestSan : null,
      pv,
    };
  });
  const acc = { w: fin(o.acc?.w) ? o.acc!.w : null, b: fin(o.acc?.b) ? o.acc!.b : null };
  const counts: Record<'w' | 'b', Record<string, number>> = { w: {}, b: {} };
  for (const c of ['w', 'b'] as const)
    for (const [k, n] of Object.entries(o.counts?.[c] ?? {})) if (GRADES.has(k) && Number.isInteger(n)) counts[c][k] = n as number;
  return {
    v: 1,
    depth: fin(o.depth) ? o.depth : null,
    engine: String(o.engine ?? '').slice(0, 40),
    evals: o.evals as number[],
    plies,
    acc,
    counts,
    at: String(o.at ?? '').slice(0, 40),
  };
}
