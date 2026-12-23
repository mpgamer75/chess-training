import type { GameStore, NewGame } from '@/lib/client/store';
import { dedupKey, withOpening } from '@/lib/importGames';

/** Enregistre plusieurs parties, sans celles déjà présentes. Renvoie le nombre ajouté. */
export async function saveGames(store: GameStore, games: NewGame[]): Promise<number> {
  const known = new Set((await store.list()).map(dedupKey));
  let n = 0;
  for (const g of games) {
    const key = dedupKey({ ...g, ply_count: g.moves.length });
    if (known.has(key)) continue;
    await store.create(await withOpening(g));
    known.add(key);
    n++;
  }
  return n;
}
