// Revue de partie façon chess.com : précision, notes des coups, moments clés.
// La classification est une fonction pure (testée) ; analyzeGame l'alimente avec Stockfish.
import { Chess, type Move } from 'chess.js';
import type { Engine, EngineLine } from './engine/uci';
import { bookPlies, isMateScore, lineToWhite, MATE_SCORE, PIECE_VALUE, terminalEval, tryMove, uciToSan, winp } from './chess';

export type Grade = 'brill' | 'great' | 'best' | 'exc' | 'good' | 'book' | 'inac' | 'mist' | 'miss' | 'blun';

export const GRADES: Record<Grade, { name: string; symbol: string; color: string }> = {
  brill: { name: 'Brillant', symbol: '!!', color: '#1baca6' },
  great: { name: 'Très bon coup', symbol: '!', color: '#5c8bb0' },
  best: { name: 'Meilleur coup', symbol: '★', color: '#81b64c' },
  exc: { name: 'Excellent', symbol: '✓', color: '#96bc4b' },
  good: { name: 'Bon', symbol: '✓', color: '#97af8b' },
  book: { name: 'Théorie', symbol: '◆', color: '#a88865' },
  inac: { name: 'Imprécision', symbol: '?!', color: '#f0c15c' },
  mist: { name: 'Erreur', symbol: '?', color: '#ffa459' },
  miss: { name: 'Occasion manquée', symbol: '✕', color: '#ff7769' },
  blun: { name: 'Gaffe', symbol: '??', color: '#fa412d' },
};
export const GRADE_ORDER: Grade[] = ['brill', 'great', 'best', 'exc', 'good', 'book', 'inac', 'mist', 'miss', 'blun'];
export const BAD_GRADES: Grade[] = ['inac', 'mist', 'miss', 'blun'];

export interface PlyReview {
  k: Grade;
  /** Perte en points de chances de gain. */
  loss: number;
  best: string | null;
  bestSan: string | null;
  pv: string[];
}
export interface Analysis {
  v: 1;
  depth: number;
  engine: string;
  /** Évaluation côté Blancs avant chaque coup, plus la position finale (n + 1 valeurs). */
  evals: number[];
  plies: PlyReview[];
  acc: { w: number | null; b: number | null };
  counts: { w: Partial<Record<Grade, number>>; b: Partial<Record<Grade, number>> };
  at: string;
}

/** Une position analysée : évaluation côté Blancs et les deux meilleures lignes. */
export interface PositionEval {
  w: number;
  l0?: EngineLine;
  l1?: EngineLine;
}

export const accuracyOf = (loss: number) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
const cap = (v: number) => Math.max(-MATE_SCORE, Math.min(MATE_SCORE, v));

/** Un coup sacrifie-t-il au moins 2 points de matériel (pièce laissée en prise ou prise par moins cher) ? */
export function isSacrifice(beforeFen: string, m: Move): boolean {
  if (m.piece === 'p' || m.piece === 'k') return false;
  const after = new Chess(beforeFen);
  if (!tryMove(after, m.san)) return false;
  const caps = after.moves({ verbose: true }).filter((x) => x.to === m.to && x.captured);
  if (!caps.length) return false;
  const gain = m.captured ? PIECE_VALUE[m.captured] : 0;
  // Comme chess.com : une pièce qui peut être prise et qui rapporte au moins 2 points de moins qu'elle ne vaut
  // est un sacrifice, même si elle est défendue (Txd7 dans la partie de l'Opéra est un sacrifice de qualité).
  return PIECE_VALUE[m.piece] - gain >= 2;
}

function lineScore(l: EngineLine | undefined): number | null {
  if (!l) return null;
  if (l.mate != null) return l.mate > 0 ? MATE_SCORE - l.mate * 10 : -MATE_SCORE - l.mate * 10;
  return l.cp;
}

/**
 * Note chaque coup à partir des positions analysées (fens.length === moves.length + 1).
 * `knownPlies` : demi-coups qui restent dans le grand livre des noms. Il contient aussi de mauvaises ouvertures :
 * un coup n'y est « Théorie » que s'il perd moins de 5 points.
 * Règles : voir CLAUDE.md, section « Analyse et notation ».
 */
export function classifyGame(fens: string[], moves: Move[], pos: PositionEval[], depth: number, engine: string, knownPlies = 0): Analysis {
  const book = bookPlies(
    moves.map((m) => m.san),
    fens[0],
  );
  const plies: PlyReview[] = [];
  const losses: { w: number[]; b: number[] } = { w: [], b: [] };
  const counts: Analysis['counts'] = { w: {}, b: {} };
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const col = m.color;
    const s = col === 'w' ? 1 : -1;
    const Eb = s * pos[i].w;
    const Ea = s * pos[i + 1].w;
    const L0 = pos[i].l0;
    const L1 = pos[i].l1;
    const loss = Math.max(0, winp(cap(Eb)) - winp(cap(Ea)));
    const best = L0?.pv[0] ?? null;
    const uci = m.from + m.to + (m.promotion ?? '');
    const after = new Chess(fens[i + 1]);
    const theory = i < book || (i < knownPlies && loss < 5);
    const lossAdj = uci === best || theory ? 0 : loss;
    let k: Grade;
    if (theory) k = 'book';
    else if (after.isCheckmate()) k = 'best';
    else if (L0 && L0.mate != null && L0.mate > 0 && !(Ea >= MATE_SCORE - 1000)) k = 'miss';
    else if (uci === best || lossAdj < 1) {
      const s2 = lineScore(L1);
      if (isSacrifice(fens[i], m) && winp(Ea) >= 50 && (winp(Eb) < 97 || Ea >= MATE_SCORE - 1000)) k = 'brill';
      else if (uci === best && s2 != null && winp(Eb) - winp(s2) >= 15 && winp(Eb) < 97) k = 'great';
      else k = 'best';
    } else if (lossAdj < 2) k = 'exc';
    else if (lossAdj < 5) k = 'good';
    else if (lossAdj < 10) k = 'inac';
    else if (lossAdj < 20) k = 'mist';
    else k = 'blun';
    if (k === 'blun' && winp(Eb) < 15) k = 'mist'; // déjà perdu : on ne parle plus de gaffe
    plies.push({
      k,
      loss: Math.round(lossAdj * 10) / 10,
      best,
      bestSan: best ? uciToSan(fens[i], best) : null,
      pv: L0 ? L0.pv.slice(0, 10) : [],
    });
    losses[col].push(k === 'book' ? 0 : lossAdj);
    counts[col][k] = (counts[col][k] ?? 0) + 1;
  }
  const acc: Analysis['acc'] = { w: null, b: null };
  for (const col of ['w', 'b'] as const) {
    const a = losses[col].map(accuracyOf);
    if (!a.length) continue;
    const mean = a.reduce((x, y) => x + y, 0) / a.length;
    const harm = a.length / a.reduce((x, y) => x + 1 / Math.max(1, y), 0);
    acc[col] = Math.round(((mean + harm) / 2) * 10) / 10;
  }
  return { v: 1, depth, engine, evals: pos.map((p) => Math.round(p.w)), plies, acc, counts, at: new Date().toISOString() };
}

export interface AnalyzeInput {
  startFen: string;
  sans: string[];
  /** Voir classifyGame. */
  knownPlies?: number;
}
export interface AnalyzeProgress {
  phase: 'scan' | 'verify';
  done: number;
  total: number;
}

/** Analyse complète : MultiPV 2 à la profondeur choisie, puis vérification plus profonde des moments critiques. */
export async function analyzeGame(
  engine: Engine,
  input: AnalyzeInput,
  depth: number,
  engineName: string,
  onProgress?: (p: AnalyzeProgress) => void,
  signal?: AbortSignal,
): Promise<Analysis> {
  const c = new Chess(input.startFen);
  const fens = [c.fen()];
  const moves: Move[] = [];
  for (const s of input.sans) {
    const m = tryMove(c, s);
    if (!m) break;
    moves.push(m);
    fens.push(c.fen());
  }
  const evalAt = async (fen: string, d: number): Promise<PositionEval> => {
    const cc = new Chess(fen);
    const t = terminalEval(cc);
    if (t !== null) return { w: t };
    const r = await engine.search(fen, { depth: d, multipv: 2 });
    return { w: lineToWhite(r.lines[0], fen), l0: r.lines[0], l1: r.lines[1] };
  };
  const pos: PositionEval[] = [];
  for (let i = 0; i < fens.length; i++) {
    if (signal?.aborted) throw new DOMException('Analyse annulée', 'AbortError');
    pos.push(await evalAt(fens[i], depth));
    onProgress?.({ phase: 'scan', done: i + 1, total: fens.length });
  }
  // Vérification : Stockfish rate parfois un sacrifice à faible profondeur (effet d'horizon).
  const sus = new Set<number>();
  for (let i = 0; i < moves.length; i++) {
    const s = moves[i].color === 'w' ? 1 : -1;
    const d = winp(cap(s * pos[i].w)) - winp(cap(s * pos[i + 1].w));
    if (Math.abs(d) >= 8 || isMateScore(pos[i + 1].w) || isMateScore(pos[i].w)) {
      sus.add(i);
      sus.add(i + 1);
    }
  }
  const list = [...sus].filter((i) => !new Chess(fens[i]).isGameOver()).sort((a, b) => a - b).slice(0, 40);
  const deep = Math.min(22, depth + 6);
  for (let n = 0; n < list.length; n++) {
    if (signal?.aborted) throw new DOMException('Analyse annulée', 'AbortError');
    onProgress?.({ phase: 'verify', done: n, total: list.length });
    pos[list[n]] = await evalAt(fens[list[n]], deep);
  }
  return classifyGame(fens, moves, pos, depth, engineName, input.knownPlies);
}

/** Moments clés : les coups qui font le plus basculer la partie. */
export function keyMoments(a: Analysis, max = 6): number[] {
  const swings = a.plies.map((p, i) => {
    const s = i % 2 === 0 ? 1 : -1;
    return { i, d: Math.abs(winp(cap(a.evals[i])) - winp(cap(a.evals[i + 1]))), bad: BAD_GRADES.includes(p.k) || p.k === 'brill' || p.k === 'great', s };
  });
  return swings
    .filter((x) => x.bad && x.d >= 8)
    .sort((x, y) => y.d - x.d)
    .slice(0, max)
    .map((x) => x.i)
    .sort((x, y) => x - y);
}

/**
 * Estimation de performance à partir de la précision. Repère approximatif construit sur les ordres de grandeur
 * publiés pour la précision chess.com en partie rapide ; ce n'est pas un classement.
 */
export function performanceFromAccuracy(acc: number | null): number | null {
  if (acc == null) return null;
  const table: [number, number][] = [
    [30, 250], [45, 500], [55, 750], [62, 1000], [68, 1200], [73, 1400], [77, 1600], [81, 1800], [85, 2000], [88, 2200], [91, 2400], [94, 2600], [97, 2850], [100, 3100],
  ];
  if (acc <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [a1, e1] = table[i];
    const [a0, e0] = table[i - 1];
    if (acc <= a1) return Math.round((e0 + ((acc - a0) / (a1 - a0)) * (e1 - e0)) / 25) * 25;
  }
  return 3100;
}
