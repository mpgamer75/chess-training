import { describe, expect, it } from 'vitest';
import { loadBook, loadLines, openingNameOf } from '@/lib/openingBook';
import { guideFor, lineFor } from '@/lib/openingLinks';
import { GUIDES } from '@/content/guides';
import { playSans, START_FEN } from '@/lib/chess';

const s = (t: string) => t.split(' ');

describe('noms des ouvertures', () => {
  it('nomme les ouvertures courantes', async () => {
    const b = await loadBook();
    expect(b.find(s('e4 e5'))?.family).not.toMatch(/italienne/i);
    expect(b.find(s('e4 e5 Nf3 Nc6 Bc4'))?.name).toMatch(/^Partie italienne/);
    expect(b.find(s('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'))?.name).toMatch(/Najdorf/);
    expect(b.find(s('e4 c6'))).toMatchObject({ eco: 'B10', family: 'Défense Caro-Kann' });
    expect(b.find(s('d4 d5 Nf3 Nf6 Bf4'))?.name).toMatch(/^Système de Londres/);
  });
  it('reconnaît les transpositions', async () => {
    const b = await loadBook();
    const a = b.find(s('d4 Nf6 c4 e6 Nc3 Bb4'))!;
    expect(b.find(s('c4 Nf6 Nc3 e6 d4 Bb4'))?.name).toBe(a.name);
    expect(a.name).toMatch(/nimzo/i);
  });
  it('position de départ différente : pas de nom', async () => {
    expect(await openingNameOf(s('Kd2'), '4k3/8/8/8/8/8/8/4K3 w - - 0 1')).toBeNull();
  });
  it('une ligne par nom, et chaque ligne mène à son nom', async () => {
    const b = await loadBook();
    const l = await loadLines();
    expect(l.length).toBe(b.names.length);
    for (let i = 0; i < l.length; i += 25) expect(b.at(playSans(START_FEN, s(l[i])).fen())?.name, l[i]).toBe(b.names[i].name);
  });
  it('aucun tiret cadratin, noms assez courts pour la base', async () => {
    const b = await loadBook();
    for (const n of b.names) {
      expect(n.name).not.toMatch(/[—–]/);
      expect(n.name.length).toBeLessThanOrEqual(120);
    }
  });
  it('mène au guide ou à la ligne commentée', async () => {
    const b = await loadBook();
    expect(guideFor(b.find(s('d4 d5 Nf3 Nf6 Bf4'))!.name)?.href).toBe('/ouvertures/systemes/londres');
    const it = s('e4 e5 Nf3 Nc6 Bc4 Bc5');
    expect(lineFor(b, it, b.find(it)!.family)?.href).toBe('/ouvertures/italienne');
  });
  it('le montage de chaque guide porte un nom connu', async () => {
    const b = await loadBook();
    for (const g of GUIDES) expect(b.find(s(g.chapters[0].moves)), g.id).not.toBeNull();
  });
});
