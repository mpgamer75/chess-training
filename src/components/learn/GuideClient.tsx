'use client';
// Page d'un système d'ouverture : l'idée, les pièces à placer, puis les chapitres à lire et à rejouer.
import Link from 'next/link';
import { ArrowRight, BookOpenText, CheckCircle, Minus, Plus, Robot, WarningCircle } from '@phosphor-icons/react';
import type { OpeningGuide } from '@/content/types';
import { SectionBand } from '@/components/ui/SectionBand';
import { Panel } from '@/components/ui/controls';
import { MiniBoard } from '@/components/board/MiniBoard';
import { chapterFen, chapterHref, KIND_LABEL } from '@/lib/guides';
import { useGuideProgress } from '@/lib/client/guideProgress';
import { secVars } from '@/components/ui/sections';

export function GuideClient({ guide: g }: { guide: OpeningGuide }) {
  const { isDone } = useGuideProgress();
  const done = g.chapters.filter((c) => isDone(g.id, c.id)).length;
  const next = g.chapters.find((c) => !isDone(g.id, c.id)) ?? g.chapters[0];
  return (
    <div className="mx-auto max-w-[1320px] px-4 py-6 lg:px-8 lg:py-7" style={secVars('ouv')}>
      <Link href="/ouvertures" className="mb-2 inline-flex min-h-11 items-center text-sm font-semibold text-muted hover:text-ink">Ouvertures et systèmes</Link>
      <SectionBand section="ouv" icon={BookOpenText} title={g.name} lead={g.tagline} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr] lg:items-start">
        <div className="grid gap-3 lg:sticky lg:top-6">
          <div className="mx-auto w-full max-w-[380px]"><MiniBoard fen={chapterFen(g.chapters[0])} orientation={g.side} /></div>
          <p className="text-center text-sm text-muted">Le montage terminé, côté {g.side === 'w' ? 'Blancs' : 'Noirs'}. {g.level}, code {g.eco}.</p>
          <Link href={chapterHref(g, next)} className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-ink-fill px-5 font-semibold text-on-ink hover:bg-ink-hover">{done === 0 ? 'Apprendre le montage' : done === g.chapters.length ? 'Revoir le montage' : `Continuer : ${next.title}`}<ArrowRight size={18} weight="bold" className="shrink-0" /></Link>
          <Link href={`/jouer?ouverture=guide:${g.id}`} className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-rule-strong bg-sheet px-5 font-semibold hover:border-ink hover:text-ink"><Robot size={20} />S&apos;entraîner contre un bot</Link>
        </div>

        <div className="grid min-w-0 gap-6">
          <p className="max-w-[70ch] text-[17px] leading-relaxed">{g.idea}</p>

          <section aria-labelledby="h-setup">
            <h2 id="h-setup" className="mb-2 text-xl font-bold">Les pièces à placer</h2>
            <ol className="overflow-hidden rounded-lg border border-rule bg-sheet">
              {g.setup.map((s, i) => (
                <li key={i} className="grid grid-cols-[2rem_1fr] items-baseline gap-x-3 border-b border-rule px-4 py-2.5 last:border-0 sm:grid-cols-[2rem_13rem_1fr]">
                  <span className="text-right font-bold tabular" style={{ color: 'var(--sec)' }}>{i + 1}</span>
                  <span className="font-semibold">{s.piece}</span>
                  <span className="col-start-2 text-[15px] text-muted sm:col-start-3">{s.why}</span>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="h-chap">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 id="h-chap" className="text-xl font-bold">Les chapitres</h2>
              <p className="text-sm text-muted tabular">{done} sur {g.chapters.length} rejoués sans faute</p>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2">
              {g.chapters.map((c) => (
                <li key={c.id}>
                  <Link href={chapterHref(g, c)} className="grid h-full grid-cols-[96px_1fr] gap-3.5 rounded-lg border border-rule bg-sheet p-3 transition-colors hover:border-ink">
                    <MiniBoard fen={chapterFen(c)} orientation={g.side} />
                    <span className="flex min-w-0 flex-col">
                      <span className={`text-[13px] font-semibold ${c.kind === 'eviter' ? 'text-danger' : ''}`} style={c.kind === 'eviter' ? undefined : { color: 'var(--sec)' }}>{KIND_LABEL[c.kind]}</span>
                      <span className="leading-snug font-semibold">{c.title}</span>
                      <span className="mt-auto flex items-center gap-1 pt-1 text-[13px] text-muted">
                        {isDone(g.id, c.id) ? <><CheckCircle size={16} weight="fill" className="text-ok" />Rejoué sans faute</> : `${Math.ceil(c.moves.split(' ').length / 2)} coups`}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <Panel className="p-4">
              <h2 className="mb-2 font-semibold">Points forts</h2>
              <ul className="grid gap-2 text-[15px]">{g.strengths.map((t, i) => <li key={i} className="flex gap-2"><Plus size={16} weight="bold" className="mt-1 shrink-0 text-ok" aria-hidden />{t}</li>)}</ul>
            </Panel>
            <Panel className="p-4">
              <h2 className="mb-2 font-semibold">Points faibles</h2>
              <ul className="grid gap-2 text-[15px]">{g.weaknesses.map((t, i) => <li key={i} className="flex gap-2"><Minus size={16} weight="bold" className="mt-1 shrink-0 text-danger" aria-hidden />{t}</li>)}</ul>
            </Panel>
          </div>
          <Panel className="p-4">
            <h2 className="mb-2 font-semibold">Les erreurs fréquentes</h2>
            <ul className="grid gap-2 text-[15px]">{g.mistakes.map((t, i) => <li key={i} className="flex gap-2"><WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-danger" aria-hidden />{t}</li>)}</ul>
          </Panel>
          {g.opening && <Link href={`/ouvertures/${g.opening}`} className="inline-flex min-h-11 items-center gap-1 font-semibold text-ink hover:underline">Voir aussi la ligne principale commentée<ArrowRight size={16} /></Link>}
        </div>
      </div>
    </div>
  );
}
