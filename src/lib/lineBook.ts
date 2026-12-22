// Répertoire à suivre : un ensemble de lignes consulté par position (les transpositions comptent).
// Sert aux bots (ouvertures préférées, guides) et à l'entraînement d'une ouverture contre un bot.
import { Chess } from 'chess.js';
import { GUIDES } from '@/content/guides';
import { OPENINGS } from '@/content/openings';
import type { Color } from '@/content/types';
import { START_FEN, tryMove } from './chess';

const key = (fen: string) => fen.split(' ').slice(0, 3).join(' ');

export class LineBook {
  private next = new Map<string, string[]>();
  constructor(lines: string[][]) {
    for (const line of lines) {
      const c = new Chess(START_FEN);
      for (const san of line) {
        const k = key(c.fen());
        const list = this.next.get(k) ?? [];
        if (!tryMove(c, san)) break;
        // Un coup joué dans plusieurs lignes garde ses doublons : il est plus souvent choisi.
        list.push(san);
        this.next.set(k, list);
      }
    }
  }
  /** Coups du répertoire dans cette position, sans doublon, le plus fréquent d'abord. */
  moves(fen: string): string[] {
    const list = this.next.get(key(fen)) ?? [];
    const n = new Map<string, number>();
    for (const s of list) n.set(s, (n.get(s) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
  }
  /** Coup tiré au hasard, pondéré par sa fréquence. */
  pick(fen: string, rnd: number): string | null {
    const list = this.next.get(key(fen)) ?? [];
    return list.length ? list[Math.min(list.length - 1, Math.floor(rnd * list.length))] : null;
  }
}

/** Lignes jouables d'un guide : ni pièges, ni lignes à éviter, ni partie modèle. */
export function guideLines(id: string): string[][] {
  const g = GUIDES.find((x) => x.id === id);
  if (!g) return [];
  return g.chapters.filter((c) => c.kind === 'montage' || c.kind === 'plan' || c.kind === 'variante').map((c) => [...(c.pre?.split(' ') ?? []), ...c.moves.split(' ')]);
}

/** Lignes d'une référence de répertoire : `guide:<id>` ou l'identifiant d'une ligne de OPENINGS. */
export function repertoireLines(refs: string[]): string[][] {
  return refs.flatMap((r) => (r.startsWith('guide:') ? guideLines(r.slice(6)) : OPENINGS.filter((o) => o.id === r).map((o) => o.moves.split(' '))));
}

/** Ouverture à travailler contre un bot (/jouer?ouverture=guide:londres ou ?ouverture=italienne). */
export interface Study { ref: string; name: string; side: Color; href: string }
export function findStudy(ref: string | null | undefined): Study | null {
  if (!ref) return null;
  if (ref.startsWith('guide:')) {
    const g = GUIDES.find((x) => x.id === ref.slice(6));
    return g ? { ref, name: g.name, side: g.side, href: `/ouvertures/systemes/${g.id}` } : null;
  }
  const o = OPENINGS.find((x) => x.id === ref && x.cat !== 'piege');
  return o ? { ref, name: o.name, side: o.side, href: `/ouvertures/${o.id}` } : null;
}
