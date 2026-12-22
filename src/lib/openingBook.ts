// Livre des noms d'ouvertures : 3 300 noms en français, retrouvés par position (les transpositions comptent).
// Données générées par scripts/build-eco.mjs. Le fichier est lourd : il n'est chargé qu'à la demande (loadBook).
import { Chess } from 'chess.js';
import { posHash } from './ecoHash.mjs';
import { START_FEN, tryMove } from './chess';

export interface OpeningName {
  eco: string;
  /** « Défense sicilienne : variante Najdorf, attaque anglaise » */
  name: string;
  /** « Défense sicilienne » */
  family: string;
  /** Précision après la famille, sinon chaîne vide. */
  variation: string;
}
export interface OpeningHit extends OpeningName {
  /** Nombre de demi-coups après lequel la dernière position nommée est atteinte. */
  ply: number;
}
export interface BookData { names: string; pos: string }
export interface Continuation { san: string; name: OpeningName | null }

const sameStart = (fen: string) => fen.split(' ').slice(0, 3).join(' ') === START_FEN.split(' ').slice(0, 3).join(' ');

export function splitName(full: string): { family: string; variation: string } {
  const k = full.indexOf(' : ');
  return k < 0 ? { family: full, variation: '' } : { family: full.slice(0, k), variation: full.slice(k + 3) };
}

export class OpeningBook {
  readonly names: OpeningName[];
  private pos = new Map<string, number | null>();
  constructor(d: BookData) {
    this.names = d.names.split('\n').map((l) => {
      const name = l.slice(4);
      return { eco: l.slice(0, 3), name, ...splitName(name) };
    });
    for (const e of d.pos.split(' ')) {
      const k = e.indexOf(':');
      if (k < 0) this.pos.set(e, null);
      else this.pos.set(e.slice(0, k), parseInt(e.slice(k + 1), 36));
    }
  }
  /** Nom exact d'une position, ou null. */
  at(fen: string): OpeningName | null {
    const i = this.pos.get(posHash(fen));
    return i == null ? null : this.names[i];
  }
  /** La position fait-elle partie d'une ligne connue ? */
  has(fen: string): boolean {
    return this.pos.has(posHash(fen));
  }
  /** Dernière ouverture nommée atteinte par la partie. */
  find(sans: string[], startFen = START_FEN): OpeningHit | null {
    if (!sameStart(startFen)) return null;
    const c = new Chess();
    let hit: OpeningHit | null = null;
    for (let i = 0; i < Math.min(sans.length, 40); i++) {
      if (!tryMove(c, sans[i])) break;
      const n = this.at(c.fen());
      if (n) hit = { ...n, ply: i + 1 };
    }
    return hit;
  }
  /** Nombre de demi-coups consécutifs, depuis le début, qui restent dans une ligne connue. */
  plies(sans: string[], startFen = START_FEN): number {
    if (!sameStart(startFen)) return 0;
    const c = new Chess();
    for (let i = 0; i < sans.length; i++) if (!tryMove(c, sans[i]) || !this.has(c.fen())) return i;
    return sans.length;
  }
  /** Coups connus depuis une position, ceux qui portent un nom d'abord. */
  continuations(fen: string): Continuation[] {
    const c = new Chess(fen);
    const out: Continuation[] = [];
    for (const m of c.moves({ verbose: true })) if (this.has(m.after)) out.push({ san: m.san, name: this.at(m.after) });
    return out.sort((a, b) => Number(!a.name) - Number(!b.name) || (a.name?.eco ?? '').localeCompare(b.name?.eco ?? ''));
  }
}

let book: Promise<OpeningBook> | null = null;
export function loadBook(): Promise<OpeningBook> {
  book ??= import('@/content/eco/book.json').then((m) => new OpeningBook(m.default)).catch((e) => {
    book = null; // réseau coupé : on réessaiera au prochain appel
    throw e;
  });
  return book;
}

/** Coups de la ligne la plus courte de chaque nom, dans le même ordre que `names`. */
let lines: Promise<string[]> | null = null;
export function loadLines(): Promise<string[]> {
  lines ??= import('@/content/eco/lines.json').then((m) => m.default.lines.split('\n')).catch((e) => {
    lines = null;
    throw e;
  });
  return lines;
}

/** Nom complet pour l'enregistrement d'une partie ; null si le livre est indisponible ou l'ouverture inconnue. */
export async function openingNameOf(sans: string[], startFen = START_FEN): Promise<string | null> {
  try {
    return (await loadBook()).find(sans, startFen)?.name.slice(0, 120) ?? null;
  } catch {
    return null;
  }
}

/** Sans accents ni majuscules, pour la recherche. */
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ');
