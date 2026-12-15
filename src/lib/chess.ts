// Outils d'échecs communs : notation française, positions de référence, calculs d'évaluation.
import { Chess, type Move, type Square } from 'chess.js';
import { OPENINGS } from '@/content/openings';
import { GAMES } from '@/content/games';
import type { Color, FenRef } from '@/content/types';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const FILES = 'abcdefgh';
export type { Move, Square };

const FR: Record<string, string> = { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' };
/** SAN anglaise vers notation française (R, D, T, F, C). */
export function fr(san: string): string {
  return san.replace(/[KQRBN]/g, (c) => FR[c]).replace(/=([RDTFC])/, '=$1');
}

export const PIECE_NAME: Record<string, string> = { p: 'pion', n: 'cavalier', b: 'fou', r: 'tour', q: 'dame', k: 'roi' };
export const PIECE_VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Joue des coups SAN depuis une position ; lève une erreur si un coup est illégal. */
export function playSans(fen: string, sans: string[]): Chess {
  const c = new Chess(fen);
  for (const s of sans) {
    if (!tryMove(c, s)) throw new Error(`Coup illégal : ${s} dans ${c.fen()}`);
  }
  return c;
}

/** Résout `start`, une FEN, ou une référence `GAME:` / `OPEN:` / `OPEN0:`. */
export function resolveFen(ref: FenRef): string {
  if (ref === 'start') return START_FEN;
  let m: RegExpMatchArray | null;
  if ((m = ref.match(/^GAME:(\w+):(\d+)$/))) {
    const g = GAMES.find((x) => x.id === m![1]);
    if (!g) throw new Error(`Partie inconnue : ${m[1]}`);
    return playSans(START_FEN, g.moves.split(' ').slice(0, +m[2])).fen();
  }
  if ((m = ref.match(/^OPEN:(\w+):(\d+)$/))) {
    const o = OPENINGS.find((x) => x.id === m![1]);
    if (!o) throw new Error(`Ouverture inconnue : ${m[1]}`);
    return playSans(START_FEN, o.moves.split(' ').slice(0, +m[2])).fen();
  }
  if ((m = ref.match(/^OPEN0:(.*)$/))) return playSans(START_FEN, m[1].split(' ')).fen();
  return ref;
}

/** Joue un coup (SAN ou {from,to,promotion}) sans lever d'erreur. */
export function tryMove(c: Chess, mv: string | { from: string; to: string; promotion?: string }): Move | null {
  try {
    return c.move(mv as Parameters<Chess['move']>[0]);
  } catch {
    return null;
  }
}

export function uciToMove(uci: string) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined };
}
export function moveToUci(m: { from: string; to: string; promotion?: string }) {
  return m.from + m.to + (m.promotion ?? '');
}
/** SAN d'un coup UCI dans une position (null si illégal). */
export function uciToSan(fen: string, uci: string): string | null {
  const m = tryMove(new Chess(fen), uciToMove(uci));
  return m ? m.san : null;
}

export const turnOf = (fen: string): Color => (fen.split(' ')[1] as Color) ?? 'w';

/* ---------- Évaluations ---------- */

export const MATE_SCORE = 10000;

/** Score d'une ligne moteur (point de vue du camp au trait) ramené côté Blancs, en centipions. Mat = ±(10000 - 10n). */
export function lineToWhite(line: { cp: number | null; mate: number | null } | null | undefined, fen: string): number {
  if (!line) return 0;
  const s = turnOf(fen) === 'w' ? 1 : -1;
  if (line.mate != null) {
    if (line.mate === 0) return -s * MATE_SCORE;
    return s * (line.mate > 0 ? MATE_SCORE - line.mate * 10 : -MATE_SCORE - line.mate * 10);
  }
  return s * (line.cp ?? 0);
}

/** Évaluation côté Blancs d'une position terminée (mat, pat, matériel insuffisant). null si la partie continue. */
export function terminalEval(c: Chess): number | null {
  if (c.isCheckmate()) return c.turn() === 'w' ? -MATE_SCORE : MATE_SCORE;
  if (c.isStalemate() || c.isInsufficientMaterial() || c.isThreefoldRepetition() || c.isDrawByFiftyMoves()) return 0;
  return null;
}

/** Chances de gain (0 à 100) pour une évaluation en centipions, formule de Lichess reprise par chess.com. */
export function winp(cp: number): number {
  const v = Math.max(-MATE_SCORE, Math.min(MATE_SCORE, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * v)) - 1);
}

export const isMateScore = (v: number) => Math.abs(v) >= MATE_SCORE - 1000;
export const mateIn = (v: number) => Math.round((MATE_SCORE - Math.abs(v)) / 10);

/** Texte d'une évaluation côté Blancs : +1,4 / -0,3 / M3 / -M2. */
export function formatEval(v: number): string {
  if (isMateScore(v)) {
    const n = mateIn(v);
    if (n === 0) return v > 0 ? '1-0' : '0-1';
    return (v > 0 ? 'M' : '-M') + n;
  }
  const p = v / 100;
  return (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p).toFixed(Math.abs(p) >= 10 ? 0 : 1).replace('.', ',');
}

/* ---------- Matériel ---------- */

/** Pièces prises par chaque camp et avantage matériel (points) des Blancs. */
export function material(fen: string) {
  const start: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const count = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 } as Record<string, number>, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } as Record<string, number> };
  for (const ch of fen.split(' ')[0]) {
    const l = ch.toLowerCase();
    if (l in start) count[ch === l ? 'b' : 'w'][l]++;
  }
  const taken = { w: [] as string[], b: [] as string[] }; // pièces prises PAR ce camp
  let diff = 0;
  for (const p of ['q', 'r', 'b', 'n', 'p']) {
    const lostW = Math.max(0, start[p] - count.w[p]);
    const lostB = Math.max(0, start[p] - count.b[p]);
    for (let i = 0; i < lostB; i++) taken.w.push(p);
    for (let i = 0; i < lostW; i++) taken.b.push(p);
    diff += (count.w[p] - count.b[p]) * PIECE_VALUE[p];
  }
  return { taken, diff };
}

/** Nombre de demi-coups au début de `sans` qui suivent une ligne d'ouverture (hors pièges). */
export function bookPlies(sans: string[], startFen: string): number {
  if (startFen.split(' ').slice(0, 4).join(' ') !== START_FEN.split(' ').slice(0, 4).join(' ')) return 0;
  let best = 0;
  for (const o of OPENINGS) {
    if (o.cat === 'piege') continue;
    const mv = o.moves.split(' ');
    let k = 0;
    while (k < sans.length && k < mv.length && sans[k] === mv[k]) k++;
    if (k > best) best = k;
  }
  return best;
}

/** Ouverture la plus longue qui correspond au début de la partie. */
export function detectOpening(sans: string[]): string | null {
  let best: { n: number; name: string } | null = null;
  for (const o of OPENINGS) {
    const mv = o.moves.split(' ');
    let k = 0;
    while (k < sans.length && k < mv.length && sans[k] === mv[k]) k++;
    if (k >= 2 && (!best || k > best.n)) best = { n: k, name: o.name };
  }
  return best?.name ?? null;
}

/** Nettoie un PGN exporté de chess.com ou Lichess (horloges, variantes, NAG, « 1... »). */
export function cleanPgn(t: string): string {
  t = t.replace(/\r\n?/g, '\n').replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ').replace(/\$\d+/g, ' ');
  let prev;
  do {
    prev = t;
    t = t.replace(/\([^()]*\)/g, ' ');
  } while (t !== prev);
  const lines = t.split('\n');
  const head = lines.filter((l) => /^\s*\[.*\]\s*$/.test(l)).map((l) => l.trim());
  const body = lines
    .filter((l) => !/^\s*\[.*\]\s*$/.test(l))
    .join(' ')
    .replace(/\b\d+\.\.\.\s*/g, ' ')
    .replace(/[!?]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return (head.length ? head.join('\n') + '\n\n' : '') + body;
}
