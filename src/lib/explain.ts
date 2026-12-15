// Explications en français d'un coup analysé, à partir des lignes du moteur.
import { Chess } from 'chess.js';
import { fr, isMateScore, mateIn, PIECE_NAME, tryMove, uciToMove } from './chess';
import { type Analysis, BAD_GRADES } from './review';

const ART: Record<string, string> = { p: 'le pion', n: 'le cavalier', b: 'le fou', r: 'la tour', q: 'la dame', k: 'le roi' };

/** SAN françaises d'une suite UCI depuis une position (s'arrête au premier coup illisible). */
export function pvSans(fen: string, pv: string[], max = 8): string[] {
  const c = new Chess(fen);
  const out: string[] = [];
  for (const u of pv.slice(0, max)) {
    const m = tryMove(c, uciToMove(u));
    if (!m) break;
    out.push(m.san);
  }
  return out;
}

/** Explication du coup `i` (0-based) d'une partie analysée. */
export function explainPly(fens: string[], sans: string[], a: Analysis, i: number): string {
  const p = a.plies[i];
  if (!p) return '';
  const before = new Chess(fens[i]);
  const played = tryMove(new Chess(fens[i]), sans[i]);
  const me = before.turn();
  const sign = me === 'w' ? 1 : -1;
  const after = a.evals[i + 1] * sign;
  const name = fr(sans[i]);
  if (p.k === 'book') return `${name} est un coup de théorie : il suit une ligne d'ouverture connue.`;
  if (played && new Chess(fens[i + 1]).isCheckmate()) return `${name} : échec et mat.`;
  const parts: string[] = [];
  if (p.k === 'brill') parts.push(`${name} est brillant : un sacrifice qui reste le meilleur coup.`);
  else if (p.k === 'great') parts.push(`${name} est le seul bon coup de la position.`);
  else if (p.k === 'best') parts.push(`${name} est le coup de Stockfish.`);
  else if (p.k === 'exc' || p.k === 'good') parts.push(`${name} est ${p.k === 'exc' ? 'excellent' : 'un bon coup'}.`);
  else parts.push(`${name} est ${p.k === 'inac' ? 'une imprécision' : p.k === 'mist' ? 'une erreur' : p.k === 'miss' ? 'une occasion manquée' : 'une gaffe'}.`);

  if (BAD_GRADES.includes(p.k) || p.k === 'good' || p.k === 'exc') {
    // Pourquoi c'est mauvais : la meilleure réponse adverse.
    const reply = a.plies[i + 1]?.best;
    if (BAD_GRADES.includes(p.k) && isMateScore(a.evals[i + 1]) && after < 0) {
      parts.push(`Il permet un mat en ${mateIn(a.evals[i + 1])}.`);
    } else if (BAD_GRADES.includes(p.k) && reply) {
      const c2 = new Chess(fens[i + 1]);
      const r = tryMove(c2, uciToMove(reply));
      if (r?.captured) parts.push(`L'adversaire répond ${fr(r.san)} et prend ${ART[r.captured]} en ${r.to}.`);
      else if (r?.san.includes('+')) parts.push(`L'adversaire répond ${fr(r.san)} avec échec.`);
    }
    if (p.k === 'miss' && p.bestSan) parts.push(`Il y avait un mat forcé qui commençait par ${fr(p.bestSan)}.`);
    else if (p.bestSan && p.best) {
      const bm = tryMove(new Chess(fens[i]), uciToMove(p.best));
      let why = '';
      if (bm?.captured) why = `, qui prend ${ART[bm.captured]} en ${bm.to}`;
      else if (bm?.san.includes('+')) why = ', avec échec';
      else if (bm?.promotion) why = `, qui promeut en ${PIECE_NAME[bm.promotion]}`;
      parts.push(`Le meilleur coup était ${fr(p.bestSan)}${why}.`);
    }
    if (BAD_GRADES.includes(p.k)) parts.push(`Il coûte environ ${Math.round(p.loss)} points de chances de gain.`);
  }
  return parts.join(' ');
}
