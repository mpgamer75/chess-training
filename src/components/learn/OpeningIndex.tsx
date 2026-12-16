'use client';
import { SectionBand } from '@/components/ui/SectionBand';
import { BookOpenText as BookOpenTextIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import Link from 'next/link';
import { OPENINGS, OPENING_CATEGORIES } from '@/content/openings';
import { Segmented } from '@/components/ui/controls';
import { fr } from '@/lib/chess';

export function OpeningIndex() {
  const [cat, setCat] = useState<string>('all');
  const list = OPENINGS.filter((o) => cat === 'all' || o.cat === cat);
  return (
    <div className="mx-auto max-w-[1520px] px-4 py-6 lg:px-8 lg:py-7">
      <SectionBand section="ouv" icon={BookOpenTextIcon} title="Ouvertures" lead="Les grandes lignes à connaître, avec l'idée, les plans et un commentaire à chaque coup clé. Le mode « Rejoue la ligne » te fait jouer ton camp de mémoire." />
      <div className="-mx-4 mb-4 overflow-x-auto px-4">
        <Segmented label="Catégorie" value={cat} onChange={setCat} options={OPENING_CATEGORIES.map(([v, l]) => ({ value: v, label: l }))} />
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((o) => (
          <li key={o.id}>
            <Link href={`/ouvertures/${o.id}`} className="grid h-full gap-1.5 rounded-lg border border-rule bg-sheet p-4 transition-colors hover:border-ink">
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">{o.name}</span>
                <span className="shrink-0 text-[13px] text-faint tabular">{o.eco}</span>
              </span>
              <span className="truncate text-sm text-muted tabular">{o.moves.split(' ').slice(0, 8).map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}.${fr(m)}` : fr(m))).join(' ')}{o.moves.split(' ').length > 8 ? ' …' : ''}</span>
              <span className="line-clamp-2 text-[15px]">{o.idea}</span>
              <span className="text-[13px] font-medium text-muted">{o.cat === 'piege' ? 'Piège' : `Pour les ${o.side === 'w' ? 'Blancs' : 'Noirs'}`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
