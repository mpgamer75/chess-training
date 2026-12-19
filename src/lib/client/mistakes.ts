// Tes erreurs en exercices, avec répétition espacée (boîtes de Leitner), gardées dans ce navigateur.
// Une position = une partie + un demi-coup. Ratée ou réponse vue : revient le lendemain.
// Trouvée : revient après 3, puis 7, puis 21 jours.
import { Chess } from 'chess.js';
import { BAD_GRADES, type Grade } from '@/lib/review';
import { tryMove } from '@/lib/chess';
import type { GameRecord } from './store';

export const MISTAKES_KEY = 'ee.mistakes.v1';
/** Intervalle en jours de chaque boîte. */
export const INTERVALS = [1, 3, 7, 21] as const;

export interface MistakeCard {
  /** Boîte de Leitner, de 0 à 3. */
  box: number;
  /** Jour de la prochaine révision, AAAA-MM-JJ (heure locale). */
  due: string;
  last: 'ok' | 'ko';
  /** Nombre de révisions. */
  reps: number;
  at: string;
}
export type MistakeDeck = Record<string, MistakeCard>;

export interface Mistake {
  key: string;
  gameId: string;
  ply: number;
  fen: string;
  played: string;
  playedUci: string;
  best: string;
  bestSan: string;
  k: Grade;
  date: string;
  opp: string;
}

export const mistakeKey = (gameId: string, ply: number) => `${gameId}:${ply}`;

/** Jour local AAAA-MM-JJ. */
export function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Nouvelle fiche après une révision : ratée (ou réponse vue) en boîte 0, trouvée dans la boîte suivante. */
export function schedule(prev: MistakeCard | undefined, solved: boolean, now: Date): MistakeCard {
  const box = solved ? Math.min((prev?.box ?? 0) + 1, INTERVALS.length - 1) : 0;
  return { box, due: dayKey(addDays(now, INTERVALS[box])), last: solved ? 'ok' : 'ko', reps: (prev?.reps ?? 0) + 1, at: now.toISOString() };
}

export function isDue(card: MistakeCard, now: Date) {
  return card.due <= dayKey(now);
}

/** File du jour : d'abord les positions à revoir (les plus en retard d'abord), puis les nouvelles. */
export function buildQueue<T extends { key: string }>(items: T[], deck: MistakeDeck, now: Date): { queue: T[]; due: number; fresh: number; next: string | null } {
  const due = items.filter((m) => deck[m.key] && isDue(deck[m.key], now)).sort((a, b) => deck[a.key].due.localeCompare(deck[b.key].due));
  const fresh = items.filter((m) => !deck[m.key]);
  const later = items.filter((m) => deck[m.key] && !isDue(deck[m.key], now)).map((m) => deck[m.key].due).sort();
  return { queue: [...due, ...fresh], due: due.length, fresh: fresh.length, next: later[0] ?? null };
}

/** Positions où le joueur a commis une erreur, une gaffe ou manqué une occasion (pas les imprécisions). */
export function extractMistakes(g: GameRecord): Mistake[] {
  if (!g.analysis || !g.player_color) return [];
  const out: Mistake[] = [];
  const c = new Chess(g.start_fen);
  for (let idx = 0; idx < g.moves.length; idx++) {
    const m = g.moves[idx];
    const before = c.fen();
    const mine = c.turn() === g.player_color;
    if (!tryMove(c, m.san)) break;
    const p = g.analysis.plies[idx];
    if (mine && p && BAD_GRADES.includes(p.k) && p.k !== 'inac' && p.best && p.bestSan && p.best !== m.uci) {
      out.push({ key: mistakeKey(g.id, idx), gameId: g.id, ply: idx, fen: before, played: m.san, playedUci: m.uci, best: p.best, bestSan: p.bestSan, k: p.k, date: g.created_at, opp: g.player_color === 'w' ? g.black : g.white });
    }
  }
  return out;
}

export function readDeck(): MistakeDeck {
  try {
    const v = JSON.parse(localStorage.getItem(MISTAKES_KEY) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

/** Enregistre le résultat d'une révision et renvoie le paquet à jour. */
export function recordReview(key: string, solved: boolean, now = new Date()): MistakeDeck {
  const deck = readDeck();
  const next = { ...deck, [key]: schedule(deck[key], solved, now) };
  try {
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(next));
  } catch {
    /* navigation privée : les révisions ne seront pas gardées */
  }
  return next;
}
