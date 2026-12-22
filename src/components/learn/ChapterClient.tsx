'use client';
// Un chapitre de guide : lecture commentée puis entraînement, avec le chapitre suivant au bout.
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react';
import type { GuideChapter, OpeningGuide } from '@/content/types';
import { chapterHref, chapterPre, chapterSans, KIND_LABEL } from '@/lib/guides';
import { useGuideProgress } from '@/lib/client/guideProgress';
import { LineViewer } from './LineViewer';

// Tableaux stables : LineViewer recalcule la ligne quand ils changent d'identité.
const cache = new WeakMap<GuideChapter, { pre: string[]; moves: string[] }>();
function lineOf(c: GuideChapter) {
  let v = cache.get(c);
  if (!v) cache.set(c, (v = { pre: chapterPre(c), moves: chapterSans(c) }));
  return v;
}

export function ChapterClient({ guide: g, chapter: c }: { guide: OpeningGuide; chapter: GuideChapter }) {
  const { mark } = useGuideProgress();
  const i = g.chapters.findIndex((x) => x.id === c.id);
  const next = g.chapters[i + 1];
  const { pre, moves } = lineOf(c);
  return (
    <LineViewer
      title={c.title}
      subtitle={g.name}
      backHref={`/ouvertures/systemes/${g.id}`}
      pre={pre}
      moves={moves}
      notes={c.notes}
      // Dans un piège à éviter, on joue le camp qui punit : on retient mieux la faute.
      side={c.kind === 'eviter' ? (g.side === 'w' ? 'b' : 'w') : g.side}
      arrows={c.arrows}
      result={c.result}
      trainLabel={c.kind === 'eviter' ? 'Punis la faute' : 'À toi de jouer'}
      trainDone="Chapitre terminé. Rejoue-le demain pour le garder en mémoire."
      onTrained={(errors) => { if (errors === 0) mark(g.id, c.id); }}
      intro={
        <>
          <p className="text-sm font-semibold" style={{ color: c.kind === 'eviter' ? 'var(--danger)' : 'var(--sec-ouv)' }}>{KIND_LABEL[c.kind]}, chapitre {i + 1} sur {g.chapters.length}</p>
          {c.intro.map((t, k) => <p key={k}>{t}</p>)}
          <p className="text-sm text-muted">Avance coup par coup avec les flèches, puis rejoue la ligne de mémoire.</p>
        </>
      }
      footer={
        <Link href={next ? chapterHref(g, next) : `/jouer?ouverture=guide:${g.id}`} className="flex min-h-12 items-center justify-between gap-3 rounded-md border border-rule-strong bg-sheet px-4 py-2 font-semibold hover:border-ink hover:text-ink">
          <span className="min-w-0"><span className="block text-[13px] font-normal text-muted">{next ? 'Chapitre suivant' : 'Mets-le en pratique'}</span>{next ? next.title : `${g.name} contre un bot`}</span>
          <ArrowRight size={18} className="shrink-0" />
        </Link>
      }
    />
  );
}
