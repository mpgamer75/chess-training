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
  // chess.js met « ? » quand l'en-tête manque.
  const name = (v: string | undefined, def: string) => (v && !/^\?+$/.test(v.trim()) ? v : def).slice(0, 60);
  const mate: GameResult = c.isCheckmate() ? (c.turn() === 'w' ? '0-1' : '1-0') : '*';
  return {
    ok: true,
    game: {
      source: 'import',
      white: name(h.White, 'Blancs'),
      black: name(h.Black, 'Noirs'),
      player_color: color,
      level: null,
      result: normResult(h.Result) === '*' ? mate : normResult(h.Result),
      termination: h.Termination?.slice(0, 30) ?? null,
      // Nom du site (souvent en anglais) en attendant : withOpening() met le nom français du livre.
      opening: h.Opening?.slice(0, 120) ?? null,
      start_fen: moves[0].before,
      pgn: clean.slice(0, 20000),
      moves: moves.map((m) => ({ san: m.san, uci: moveToUci(m) })),
    },
  };
}

/* ---------- Texte collé ou fichier : PGN (un ou plusieurs), FEN suivie de coups, suite de FEN ---------- */
export const IMPORT_TEXT_MAX = 50;
const FEN_START = /^\s*([pnbrqkPNBRQK1-8]+(?:\/[pnbrqkPNBRQK1-8]+){7})\s+([wb])\s+(-|[KQkq]{1,4})\s+(-|[a-h][36])(?:\s+(\d+)\s+(\d+)(?![.\d]))?(?=\s|$)/;

/** FEN en tête d'un texte (compteurs facultatifs) et ce qui la suit. */
function takeFen(text: string): { fen: string; rest: string } | null {
  const m = text.match(FEN_START);
  if (!m) return null;
  return { fen: `${m[1]} ${m[2]} ${m[3]} ${m[4]} ${m[5] ?? 0} ${m[6] ?? 1}`, rest: text.slice(m[0].length).trim() };
}

/** Découpe un fichier de plusieurs parties : un en-tête après des coups ouvre une nouvelle partie. */
export function splitPgn(text: string): string[] {
  const out: string[][] = [[]];
  let body = false;
  for (const line of text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')) {
    const header = /^\s*\[[A-Za-z0-9_]+\s+".*"\]\s*$/.test(line);
    if (header && body) {
      out.push([]);
      body = false;
    } else if (!header && line.trim()) body = true;
    out[out.length - 1].push(line);
  }
  return out.map((l) => l.join('\n').trim()).filter(Boolean);
}

const FR_PIECE: Record<string, string> = { R: 'K', D: 'Q', T: 'R', F: 'B', C: 'N' };
/** Coups en notation française (Cf3, Dxf7, e8=D) vers la notation anglaise des PGN. En-têtes intacts. */
export function frenchToSan(pgn: string): string {
  return pgn.split('\n').map((l) => (/^\s*\[/.test(l) ? l : l
    .replace(/(^|[\s.])([RDTFC])(?=[a-h1-8x])/g, (_, a: string, p: string) => a + FR_PIECE[p])
    .replace(/=?([DTFC])(?=[+#]?(\s|$))/g, (_, p: string) => `=${FR_PIECE[p]}`))).join('\n');
}

function readPgn(pgn: string, color: 'w' | 'b' | null): PgnToGame {
  const r = pgnToGame(pgn, color);
  if (r.ok) return r;
  const fr = pgnToGame(frenchToSan(cleanPgn(pgn)), color);
  return fr.ok ? fr : r;
}

/** Partie enregistrable à partir de coups joués sur l'échiquier. */
export function gameFromMoves(startFen: string, sans: string[], info: { white?: string; black?: string; result?: GameResult; color?: 'w' | 'b' | null } = {}): NewGame {
  const c = new Chess(startFen);
  const moves = sans.map((s) => c.move(s));
  const result: GameResult = c.isCheckmate() ? (c.turn() === 'w' ? '0-1' : '1-0') : c.isGameOver() ? '1/2-1/2' : (info.result ?? '*');
  const white = (info.white || 'Blancs').slice(0, 60);
  const black = (info.black || 'Noirs').slice(0, 60);
  c.setHeader('White', white);
  c.setHeader('Black', black);
  c.setHeader('Result', result);
  return {
    source: 'import', white, black, player_color: info.color ?? null, level: null, result, termination: null, opening: null,
    start_fen: new Chess(startFen).fen(), pgn: c.pgn().slice(0, 20000), moves: moves.map((m) => ({ san: m.san, uci: moveToUci(m) })),
  };
}

/** Retrouve les coups entre des positions successives. */
function gameFromFens(fens: string[], color: 'w' | 'b' | null): PgnToGame {
  const c = new Chess(fens[0]);
  const same = (a: string, b: string) => a.split(' ').slice(0, 2).join(' ') === b.split(' ').slice(0, 2).join(' ');
  const sans: string[] = [];
  for (let i = 1; i < fens.length; i++) {
    if (same(fens[i], c.fen())) continue;
    const m = c.moves({ verbose: true }).find((x) => same(x.after, fens[i]));
    if (!m) return { ok: false, error: `Aucun coup légal ne mène de la position ${i} à la position ${i + 1}. Il faut une FEN après chaque coup, Blancs et Noirs.` };
    c.move(m.san);
    sans.push(m.san);
  }
  if (!sans.length) return { ok: false, error: 'Ces positions sont identiques : aucun coup à analyser.' };
  return { ok: true, game: gameFromMoves(fens[0], sans, { color }) };
}

export type ParsedText =
  | { kind: 'games'; games: NewGame[]; skipped: number }
  | { kind: 'position'; fen: string }
  | { kind: 'error'; error: string };

const BAD_FEN = 'Cette FEN décrit une position impossible. Vérifie les huit rangées, les deux rois et le trait.';

/** Lit tout ce qu'on peut coller : PGN, plusieurs PGN, FEN seule, FEN suivie de coups, ou une FEN par ligne. */
export function parseGames(text: string, color: 'w' | 'b' | null): ParsedText {
  const t = text.replace(/^\uFEFF/, '').trim();
  if (!t) return { kind: 'error', error: 'Colle un PGN ou une FEN, ou choisis un fichier.' };
  const head = takeFen(t);
  if (head) {
    try {
      new Chess(head.fen);
    } catch {
      return { kind: 'error', error: BAD_FEN };
    }
    if (!head.rest) return { kind: 'position', fen: head.fen };
    const lines = t.split(/\r?\n/).filter((l) => l.trim()).map(takeFen);
    let r: PgnToGame;
    if (lines.length > 1 && lines.every((l) => l && !l.rest)) {
      try {
        r = gameFromFens(lines.map((l) => l!.fen), color);
      } catch {
        return { kind: 'error', error: BAD_FEN };
      }
    } else r = readPgn(`[SetUp "1"]\n[FEN "${head.fen}"]\n\n${head.rest}`, color);
    if (!r.ok) return { kind: 'error', error: r.error.startsWith('Ce PGN') ? "La FEN est bonne, mais les coups qui la suivent sont illisibles ou illégaux dans cette position." : r.error };
    return { kind: 'games', games: [r.game], skipped: 0 };
  }
  const parts = splitPgn(t);
  const read = parts.slice(0, IMPORT_TEXT_MAX).map((p) => readPgn(p, color));
  const games = read.flatMap((r) => (r.ok ? [r.game] : []));
  if (!games.length) {
    const first = read[0];
    return { kind: 'error', error: parts.length === 1 && !first.ok ? first.error : 'Aucune partie lisible dans ce texte.' };
  }
  if (games.some((g) => g.moves.length > 600)) return { kind: 'error', error: 'Une partie dépasse 300 coups : elle est trop longue pour la revue.' };
  // Plusieurs parties : une couleur unique n'a pas de sens, on reconnaît le joueur commun.
  const me = commonPlayer(games);
  const out = games.length > 1 ? games.map((g) => ({ ...g, player_color: me ? detectColor(me, g.white, g.black) : null })) : games;
  return { kind: 'games', games: out, skipped: parts.length - games.length };
}

/** Le joueur présent dans toutes les parties d'un même fichier, s'il est seul dans ce cas. */
export function commonPlayer(games: Pick<NewGame, 'white' | 'black'>[]): string | null {
  if (games.length < 2) return null;
  const generic = ['blancs', 'noirs', '?', ''];
  const both = [games[0].white, games[0].black].filter((n) => !generic.includes(n.toLowerCase()) && games.every((g) => detectColor(n, g.white, g.black)));
  return both.length === 1 ? both[0] : null;
}

/** Remplace le nom d'ouverture du site par le nom français du livre, retrouvé par position. */
export async function withOpening(g: NewGame): Promise<NewGame> {
  return { ...g, opening: (await openingNameOf(g.moves.map((m) => m.san), g.start_fen)) ?? g.opening };
}

/** Clé de doublon : la liste des parties ne garde ni le PGN ni la date de la partie, on compare joueurs, résultat et nombre de demi-coups. */
export function dedupKey(g: { white: string; black: string; result: string; ply_count: number }) {
  return `${g.white.toLowerCase()}|${g.black.toLowerCase()}|${g.result}|${g.ply_count}`;
}
