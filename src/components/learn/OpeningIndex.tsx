'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpenText, Compass, MagnifyingGlass } from '@phosphor-icons/react';
import { SectionBand } from '@/components/ui/SectionBand';
import { MiniBoard } from '@/components/board/MiniBoard';
import { GUIDES } from '@/content/guides';
import { OPENINGS, OPENING_CATEGORIES } from '@/content/openings';
import { Segmented } from '@/components/ui/controls';
import { fr, playSans, START_FEN } from '@/lib/chess';
import { chapterFen } from '@/lib/guides';
import { plain } from '@/lib/openingBook';
import { useGuideProgress } from '@/lib/client/guideProgress';

type SideFilter = 'all' | 'w' | 'b';
const FEN: Record<string, string> = Object.fromEntries([
  ...GUIDES.map((g) => [`g:${g.id}`, chapterFen(g.chapters[0])]),
  ...OPENINGS.map((o) => [o.id, playSans(START_FEN, o.moves.split(' ').slice(0, 12)).fen()]),
]);

export function OpeningIndex() {
  const [cat, setCat] = useState<string>('all');
  const [side, setSide] = useState<SideFilter>('all');
  const [q, setQ] = useState('');
  const { isDone } = useGuideProgress();
  const words = useMemo(() => plain(q).split(/\s+/).filter(Boolean), [q]);
  const match = (...t: string[]) => words.every((w) => plain(t.join(' ')).includes(w));
  const guides = GUIDES.filter((g) => (side === 'all' || g.side === side) && match(g.name, g.eco, g.tagline));
  const list = OPENINGS.filter((o) => (cat === 'all' || o.cat === cat) && (side === 'all' || o.side === side) && match(o.name, o.eco));
  return (
    <div className="mx-auto max-w-[1520px] px-4 py-6 lg:px-8 lg:py-7">
      <SectionBand section="ouv" icon={BookOpenText} title="Ouvertures et systèmes" lead="Apprends un système complet, étudie une ligne commentée, ou retrouve le nom de n'importe quelle ouverture." />

      <div className="mb-7 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[220px] flex-1 sm:max-w-md">
          <span className="sr-only">Chercher une ouverture</span>
          <MagnifyingGlass size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Londres, sicilienne, C50…" className="h-11 w-full rounded-md border border-rule-strong bg-sheet pr-3 pl-10 outline-none focus:border-ink" />
        </label>
        <Segmented label="Couleur" value={side} onChange={setSide} options={[{ value: 'all', label: 'Tout' }, { value: 'w', label: 'Blancs' }, { value: 'b', label: 'Noirs' }]} />
        <Link href={q.trim() ? `/ouvertures/explorer?q=${encodeURIComponent(q.trim())}` : '/ouvertures/explorer'} className="inline-flex h-11 items-center gap-2 rounded-md border border-rule-strong bg-sheet px-4 text-[15px] font-semibold hover:border-ink hover:text-ink"><Compass size={18} />{q.trim() ? 'Chercher dans les 3 300 noms' : 'Explorateur : 3 300 noms'}</Link>
      </div>

      {guides.length > 0 && (
        <section aria-labelledby="h-sys" className="mb-10">
          <h2 id="h-sys" className="text-xl font-bold">Les systèmes, pas à pas</h2>
          <p className="mb-3 max-w-[70ch] text-muted">Un système se joue presque pareil contre tout. Tu apprends où vont les pièces, le plan, et quoi répondre à chaque défense.</p>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {guides.map((g) => {
              const n = g.chapters.filter((c) => isDone(g.id, c.id)).length;
              return (
                <li key={g.id}>
                  <Link href={`/ouvertures/systemes/${g.id}`} className="grid h-full grid-cols-[112px_1fr] gap-4 rounded-lg border border-rule bg-sheet p-3.5 transition-colors hover:border-ink sm:grid-cols-[128px_1fr]">
                    <MiniBoard fen={FEN[`g:${g.id}`]} orientation={g.side} />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[17px] leading-snug font-bold">{g.name}</span>
                      <span className="text-[13px] font-semibold" style={{ color: 'var(--sec-ouv)' }}>{g.side === 'w' ? 'Blancs' : 'Noirs'}, {g.level.toLowerCase()}</span>
                      <span className="mt-1 line-clamp-3 text-[15px] text-muted">{g.tagline}</span>
                      <span className="mt-auto flex items-center gap-2 pt-2 text-[13px] text-muted">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-sheet-2" aria-hidden><span className="block h-full rounded-full" style={{ width: `${(n / g.chapters.length) * 100}%`, background: 'var(--sec-ouv)' }} /></span>
                        <span className="tabular">{n}/{g.chapters.length} chapitres</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="h-lines">
        <h2 id="h-lines" className="text-xl font-bold">Les lignes commentées</h2>
        <p className="mb-3 text-muted">Une ligne principale, un commentaire à chaque coup clé, puis « Rejoue la ligne » de mémoire.</p>
        <div className="-mx-4 mb-4 overflow-x-auto px-4 pb-1">
          <Segmented label="Catégorie" value={cat} onChange={setCat} options={OPENING_CATEGORIES.map(([v, l]) => ({ value: v, label: l }))} />
        </div>
        {list.length === 0 && (
          <p className="rounded-lg border border-dashed border-rule-strong px-4 py-6 text-muted">Aucune ligne commentée ne correspond. <Link href={`/ouvertures/explorer?q=${encodeURIComponent(q.trim())}`} className="inline-flex items-center gap-1 font-semibold text-ink hover:underline">Chercher dans l&apos;explorateur<ArrowRight size={14} /></Link></p>
        )}
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((o) => (
            <li key={o.id}>
              <Link href={`/ouvertures/${o.id}`} className="grid h-full grid-cols-[84px_1fr] gap-3.5 rounded-lg border border-rule bg-sheet p-3 transition-colors hover:border-ink">
                <MiniBoard fen={FEN[o.id]} orientation={o.side} />
                <span className="min-w-0">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="leading-snug font-semibold">{o.name}</span>
                    <span className="shrink-0 text-[13px] text-muted tabular">{o.eco}</span>
                  </span>
                  <span className="block truncate text-sm text-muted tabular">{o.moves.split(' ').slice(0, 8).map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}.${fr(m)}` : fr(m))).join(' ')}</span>
                  <span className="mt-0.5 line-clamp-2 text-[15px]">{o.idea}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
