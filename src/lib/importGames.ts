// Import de parties depuis chess.com ou Lichess : fonctions pures (testées), partagées par la route serveur et la page.
import { Chess } from 'chess.js';
import { cleanPgn, moveToUci } from '@/lib/chess';
import { openingNameOf } from '@/lib/openingBook';
import type { NewGame } from '@/lib/client/store';

export type ImportSite = 'chesscom' | 'lichess';
export const IMPORT_SITES: readonly ImportSite[] = ['chesscom', 'lichess'];
export const SITE_LABEL: Record<ImportSite, string> = { chesscom: 'chess.com', lichess: 'Lichess' };
export type GameResult = '1-0' | '0-1' | '1/2-1/2' | '*';

export interface FoundGame {
  id: string;
  site: ImportSite;
  white: string;
  black: string;
  result: GameResult;
  /** Date de fin de partie, ISO 8601. */
  date: string;
  timeClass: string;
  pgn: string;
  playerColor: 'w' | 'b' | null;
}

export const IMPORT_DEFAULT_MAX = 10;
export const IMPORT_CAP = 30;
const USERNAME = /^[A-Za-z0-9_-]{2,30}$/;

export const isValidUsername = (u: unknown): u is string => typeof u === 'string' && USERNAME.test(u);
export const isImportSite = (s: unknown): s is ImportSite => typeof s === 'string' && (IMPORT_SITES as readonly string[]).includes(s);

export function clampMax(raw: string | null | undefined): number {
  const n = parseInt(raw ?? '', 10);
  if (!Number.isFinite(n) || n < 1) return IMPORT_DEFAULT_MAX;
  return Math.min(IMPORT_CAP, n);
}

/** Couleur du joueur par comparaison du pseudo, sans tenir compte de la casse. */
export function detectColor(user: string, white: string, black: string): 'w' | 'b' | null {
  const u = user.toLowerCase();
  if (white.toLowerCase() === u) return 'w';
  if (black.toLowerCase() === u) return 'b';
  return null;
}

const RESULTS: readonly string[] = ['1-0', '0-1', '1/2-1/2'];
const normResult = (r: unknown): GameResult => (typeof r === 'string' && RESULTS.includes(r) ? (r as GameResult) : '*');
const pgnHeader = (pgn: string, name: string) => pgn.match(new RegExp(`^\\[${name} "([^"]*)"\\]`, 'm'))?.[1];

const TIME_CLASS: Record<string, string> = {
  ultraBullet: 'Ultrabullet', bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapide', classical: 'Classique', daily: 'Par correspondance', correspondence: 'Par correspondance',
};
export const timeClassLabel = (t: string) => TIME_CLASS[t] ?? t;

/* ---------- chess.com ---------- */
interface ChessComPlayer { username?: string; result?: string }
interface ChessComGame { url?: string; uuid?: string; pgn?: string; time_class?: string; end_time?: number; rules?: string; white?: ChessComPlayer; black?: ChessComPlayer }

const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
function chessComResult(g: ChessComGame): GameResult {
  const fromPgn = normResult(pgnHeader(g.pgn ?? '', 'Result'));
  if (fromPgn !== '*') return fromPgn;
  if (g.white?.result === 'win') return '1-0';
  if (g.black?.result === 'win') return '0-1';
  if (g.white?.result && DRAWS.includes(g.white.result)) return '1/2-1/2';
  return '*';
}

/** Parties d'une archive mensuelle chess.com, au format compact. Variantes ignorées. */
export function fromChessCom(json: unknown, user: string): FoundGame[] {
  const games = (json as { games?: unknown })?.games;
  if (!Array.isArray(games)) return [];
  const out: FoundGame[] = [];
  for (const g of games as ChessComGame[]) {
    if (!g || typeof g.pgn !== 'string' || !g.pgn || (g.rules && g.rules !== 'chess')) continue;
    const white = String(g.white?.username ?? pgnHeader(g.pgn, 'White') ?? 'Blancs');
    const black = String(g.black?.username ?? pgnHeader(g.pgn, 'Black') ?? 'Noirs');
    const end = typeof g.end_time === 'number' ? new Date(g.end_time * 1000).toISOString() : new Date(0).toISOString();
    out.push({
      id: String(g.url ?? g.uuid ?? `${white}-${black}-${g.end_time}`),
      site: 'chesscom', white, black, result: chessComResult(g), date: end,
      timeClass: String(g.time_class ?? ''), pgn: g.pgn, playerColor: detectColor(user, white, black),
    });
  }
  return out;
}

/* ---------- Lichess ---------- */
interface LichessPlayer { user?: { name?: string; id?: string }; aiLevel?: number }
interface LichessGame { id?: string; variant?: string; speed?: string; createdAt?: number; lastMoveAt?: number; winner?: 'white' | 'black'; status?: string; players?: { white?: LichessPlayer; black?: LichessPlayer }; pgn?: string }

const lichessName = (p: LichessPlayer | undefined, fallback: string) => p?.user?.name ?? (p?.aiLevel ? `Stockfish niveau ${p.aiLevel}` : fallback);

/** Une ligne NDJSON de l'API Lichess (pgnInJson=true) au format compact, ou null si inutilisable. */
export function fromLichess(g: unknown, user: string): FoundGame | null {
  const x = g as LichessGame;
  if (!x || typeof x.pgn !== 'string' || !x.pgn || !x.id) return null;
  if (x.variant && x.variant !== 'standard') return null;
  const white = lichessName(x.players?.white, 'Blancs');
  const black = lichessName(x.players?.black, 'Noirs');
  let result = normResult(pgnHeader(x.pgn, 'Result'));
  if (result === '*') result = x.winner === 'white' ? '1-0' : x.winner === 'black' ? '0-1' : x.status === 'draw' || x.status === 'stalemate' ? '1/2-1/2' : '*';
  const t = x.lastMoveAt ?? x.createdAt ?? 0;
  return {
    id: `https://lichess.org/${x.id}`, site: 'lichess', white, black, result, date: new Date(t).toISOString(),
    timeClass: String(x.speed ?? ''), pgn: x.pgn, playerColor: detectColor(user, white, black),
  };
}

/** Réponse NDJSON complète de Lichess. */
export function parseLichessNdjson(text: string, user: string): FoundGame[] {
  const out: FoundGame[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      const g = fromLichess(JSON.parse(line), user);
      if (g) out.push(g);
    } catch {
      /* ligne illisible ignorée */
    }
  }
  return out;
}

/* ---------- PGN vers partie enregistrable (même chemin pour le collage et l'import direct) ---------- */
export type PgnToGame = { ok: true; game: NewGame } | { ok: false; error: string };

export function pgnToGame(pgn: string, color: 'w' | 'b' | null): PgnToGame {
  const clean = cleanPgn(pgn);
  const c = new Chess();
  try {
    c.loadPgn(clean);
  } catch {
    return { ok: false, error: "Ce PGN est illisible. Copie la partie entière depuis l'export chess.com ou Lichess (en-têtes compris)." };
  }
  const moves = c.history({ verbose: true });
  if (!moves.length) return { ok: false, error: 'Ce PGN ne contient aucun coup.' };
  const h = c.getHeaders();
  return {
    ok: true,
    game: {
      source: 'import',
      white: (h.White || 'Blancs').slice(0, 60),
      black: (h.Black || 'Noirs').slice(0, 60),
      player_color: color,
      level: null,
      result: normResult(h.Result),
      termination: h.Termination?.slice(0, 30) ?? null,
      // Nom du site (souvent en anglais) en attendant : withOpening() met le nom français du livre.
      opening: h.Opening?.slice(0, 120) ?? null,
      start_fen: moves[0].before,
      pgn: clean.slice(0, 20000),
      moves: moves.map((m) => ({ san: m.san, uci: moveToUci(m) })),
    },
  };
}

/** Remplace le nom d'ouverture du site par le nom français du livre, retrouvé par position. */
export async function withOpening(g: NewGame): Promise<NewGame> {
  return { ...g, opening: (await openingNameOf(g.moves.map((m) => m.san), g.start_fen)) ?? g.opening };
}

/** Clé de doublon : la liste des parties ne garde ni le PGN ni la date de la partie, on compare joueurs, résultat et nombre de demi-coups. */
export function dedupKey(g: { white: string; black: string; result: string; ply_count: number }) {
  return `${g.white.toLowerCase()}|${g.black.toLowerCase()}|${g.result}|${g.ply_count}`;
}
