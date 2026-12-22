// Du nom d'une ouverture vers ce que l'app sait en dire : guide de système ou ligne commentée.
import { GUIDES } from '@/content/guides';
import { OPENINGS } from '@/content/openings';
import type { OpeningBook } from './openingBook';

const GUIDE_NAMES: [string, RegExp][] = [
  ['londres', /^Système de Londres/],
  ['jobava', /^Système Jobava/],
  ['colle', /^Système Colle/],
  ['stonewall', /attaque Stonewall/],
  ['torre', /^Attaque Torre/],
  ['attaque-est-indienne', /^Attaque est-indienne/],
  ['est-indien', /^Défense (est-indienne|Pirc)/],
  ['caro-kann', /^Défense Caro-Kann/],
  ['scandinave', /^Défense scandinave/],
  ['stonewall-hollandais', /^Défense hollandaise/],
];

export interface OpeningLink { href: string; label: string }

/** Guide qui correspond à un nom d'ouverture. */
export function guideFor(name: string): OpeningLink | null {
  const id = GUIDE_NAMES.find(([, re]) => re.test(name))?.[0];
  const g = id && GUIDES.find((x) => x.id === id);
  return g ? { href: `/ouvertures/systemes/${g.id}`, label: `Guide : ${g.name}` } : null;
}

/** Ligne commentée de la même famille, celle qui partage le plus de coups avec la partie. */
export function lineFor(book: OpeningBook, sans: string[], family: string): OpeningLink | null {
  let best: { k: number; id: string; name: string } | null = null;
  for (const o of OPENINGS) {
    if (o.cat === 'piege') continue;
    const mv = o.moves.split(' ');
    let k = 0;
    while (k < sans.length && k < mv.length && sans[k] === mv[k]) k++;
    if (k >= 2 && (!best || k > best.k) && book.find(mv)?.family === family) best = { k, id: o.id, name: o.name };
  }
  return best && { href: `/ouvertures/${best.id}`, label: `Ligne commentée : ${best.name}` };
}
