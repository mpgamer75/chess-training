// Géométrie de l'échiquier : cases, coordonnées, destinations de prémouvement.
import { Chess, type Square } from 'chess.js';

export const FILES = 'abcdefgh';
export type Orientation = 'w' | 'b';

export function squareXY(sq: string, o: Orientation): { x: number; y: number } {
  const f = FILES.indexOf(sq[0]);
  const r = +sq[1] - 1;
  return o === 'w' ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
}

export function xyToSquare(x: number, y: number, o: Orientation): string | null {
  if (x < 0 || x > 7 || y < 0 || y > 7) return null;
  return o === 'w' ? FILES[x] + (8 - y) : FILES[7 - x] + (y + 1);
}

/** a1 est une case sombre, h1 une case claire. */
export const isLight = (sq: string) => (FILES.indexOf(sq[0]) + +sq[1]) % 2 === 0;

export interface BoardPiece {
  type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  color: 'w' | 'b';
}

/** Lit la partie « pièces » d'une FEN (sans valider le reste). */
export function piecesFromFen(fen: string): Map<string, BoardPiece> {
  const map = new Map<string, BoardPiece>();
  const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += +ch;
      else {
        const color = ch === ch.toUpperCase() ? 'w' : 'b';
        map.set(FILES[f] + (8 - i), { type: ch.toLowerCase() as BoardPiece['type'], color });
        f++;
      }
    }
  });
  return map;
}

/** Remet une carte de pièces sous forme de champ « pièces » de FEN. */
export function fenBoard(map: Map<string, BoardPiece>): string {
  const rows: string[] = [];
  for (let r = 8; r >= 1; r--) {
    let row = '';
    let empty = 0;
    for (const f of FILES) {
      const p = map.get(f + r);
      if (!p) empty++;
      else {
        if (empty) row += empty;
        empty = 0;
        row += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return rows.join('/');
}

/**
 * Destinations de prémouvement façon chess.com : la géométrie de la pièce sans tenir compte des pièces
 * qui bloquent (la position aura changé quand le coup sera joué). Les pions peuvent prémouvoir en diagonale.
 */
export function premoveTargets(map: Map<string, BoardPiece>, from: string): string[] {
  const p = map.get(from);
  if (!p) return [];
  const f = FILES.indexOf(from[0]);
  const r = +from[1];
  const out: string[] = [];
  const add = (df: number, dr: number) => {
    const nf = f + df;
    const nr = r + dr;
    if (nf < 0 || nf > 7 || nr < 1 || nr > 8) return false;
    const sq = FILES[nf] + nr;
    const occ = map.get(sq);
    if (!occ || occ.color !== p.color) out.push(sq);
    return true;
  };
  const ray = (df: number, dr: number) => {
    for (let k = 1; k < 8; k++) if (!add(df * k, dr * k)) break;
  };
  switch (p.type) {
    case 'p': {
      const d = p.color === 'w' ? 1 : -1;
      add(0, d);
      if ((p.color === 'w' && r === 2) || (p.color === 'b' && r === 7)) add(0, 2 * d);
      add(-1, d);
      add(1, d);
      break;
    }
    case 'n':
      for (const [a, b] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) add(a, b);
      break;
    case 'b':
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) ray(a, b);
      break;
    case 'r':
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ray(a, b);
      break;
    case 'q':
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) ray(a, b);
      break;
    case 'k':
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) add(a, b);
      if ((p.color === 'w' && from === 'e1') || (p.color === 'b' && from === 'e8')) {
        add(2, 0);
        add(-2, 0);
      }
      break;
  }
  return out;
}

/** Coups légaux depuis une case, sous forme { to, promotion? }. */
export function legalTargets(fen: string, from: string): { to: string; promo: boolean; capture: boolean }[] {
  try {
    const c = new Chess(fen);
    return c.moves({ square: from as Square, verbose: true }).map((m) => ({ to: m.to, promo: !!m.promotion, capture: !!m.captured }));
  } catch {
    return [];
  }
}

/** Case du roi en échec, s'il y en a un. */
export function checkSquare(fen: string): string | null {
  try {
    const c = new Chess(fen);
    if (!c.inCheck()) return null;
    const turn = c.turn();
    for (const [sq, p] of piecesFromFen(fen)) if (p.type === 'k' && p.color === turn) return sq;
  } catch {
    /* position non standard */
  }
  return null;
}
