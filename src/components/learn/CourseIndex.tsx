'use client';
import { SectionBand } from '@/components/ui/SectionBand';
import { GraduationCap as GraduationCapIcon } from '@phosphor-icons/react';
import Link from 'next/link';
import { CheckCircle, Clock, ArrowRight } from '@phosphor-icons/react';
import { LESSONS } from '@/content/lessons';
import type { LessonUnit } from '@/content/types';
import { useProgress } from '@/lib/client/progress';
import GlareHover from '@/components/reactbits/GlareHover';
import { secVars, type Section } from '@/components/ui/sections';

const UNIT_SEC: Record<LessonUnit, Section> = { 'Les bases': 'cours', Ouverture: 'ouv', Tactique: 'exo', Stratégie: 'parties', Finales: 'mats' };

const UNITS: { unit: LessonUnit; lead: string }[] = [
  { unit: 'Les bases', lead: 'Les règles qui comptent en partie : valeur des pièces, échec, mat et pat, coups spéciaux.' },
  { unit: 'Ouverture', lead: 'Sortir ses pièces, prendre le centre, éviter les pièges classiques.' },
  { unit: 'Tactique', lead: 'Les motifs qui gagnent du matériel ou matent : fourchette, clouage, découverte et les autres.' },
  { unit: 'Stratégie', lead: 'Que faire quand il n\'y a pas de tactique : structure de pions, bonnes pièces, colonnes.' },
  { unit: 'Finales', lead: 'Les mats de base et les finales qu\'il faut savoir gagner ou tenir.' },
];

export function CourseIndex() {
  const { progress } = useProgress();
  const started = LESSONS.find((l) => progress.lessons[l.id] && !progress.lessons[l.id].done);
  const doneCount = LESSONS.filter((l) => progress.lessons[l.id]?.done).length;
  return (
    <div className="mx-auto max-w-[1520px] px-4 py-6 lg:px-8 lg:py-7">
      <SectionBand section="cours" icon={GraduationCapIcon} title="Cours" lead={`${LESSONS.length} leçons interactives, de la marche des pièces aux finales. Chaque leçon mêle théorie, démonstrations commentées, questions et exercices vérifiés par Stockfish.`}>
        <div className="text-right">
          <p className="text-2xl font-bold tabular">{doneCount} <span className="text-base font-medium text-muted">sur {LESSONS.length}</span></p>
          <p className="text-sm text-muted">leçons terminées</p>
        </div>
      </SectionBand>

      {started && (
        <GlareHover width="100%" height="auto" background="var(--sec-cours)" borderRadius="10px" borderColor="transparent" glareColor="#ffffff" glareOpacity={0.35} className="mb-6">
          <Link href={`/cours/${started.id}`} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-white">
            <span>
              <span className="block text-sm opacity-85">Reprendre là où tu t&apos;es arrêté</span>
              <span className="block text-lg font-semibold">{started.title}</span>
            </span>
            <ArrowRight size={22} weight="bold" />
          </Link>
        </GlareHover>
      )}

      <div className="grid gap-8 xl:grid-cols-2 xl:gap-x-8">
        {UNITS.map(({ unit, lead }) => {
          const lessons = LESSONS.filter((l) => l.unit === unit);
          if (!lessons.length) return null;
          return (
            <section key={unit} aria-labelledby={`u-${unit}`} style={secVars(UNIT_SEC[unit])}>
              <h2 id={`u-${unit}`} className="flex items-center gap-2.5 text-xl font-bold"><span className="sec-chip grid h-8 min-w-8 place-items-center rounded-md px-1.5 text-sm font-extrabold tabular">{UNITS.findIndex((u) => u.unit === unit) + 1}</span>{unit}</h2>
              <p className="mb-3 text-muted">{lead}</p>
              <ol className="overflow-hidden rounded-lg border border-rule bg-sheet">
                {lessons.map((l) => {
                  const p = progress.lessons[l.id];
                  const n = LESSONS.indexOf(l) + 1;
                  return (
                    <li key={l.id} className="border-b border-rule last:border-0">
                      <Link href={`/cours/${l.id}`} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-3 py-3 hover:bg-sheet-2 sm:px-4">
                        <span className="text-right text-sm font-bold tabular" style={{ color: 'var(--sec)' }}>{n}</span>
                        <span className="min-w-0">
                          <span className="block font-semibold">{l.title}</span>
                          <span className="block truncate text-sm text-muted">{l.summary}</span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                            <span className="rounded-[3px] px-1.5 py-0.5 font-semibold" style={{ background: 'var(--sec-tint)', color: 'var(--sec)' }}>{l.level}</span>
                            <span className="inline-flex items-center gap-1"><Clock size={14} />{l.minutes} min</span>
                            <span>{l.steps.length} étapes</span>
                          </span>
                        </span>
                        <span className="w-24 text-right">
                          {p?.done ? (
                            <span className="inline-flex items-center gap-1 text-sm font-semibold text-ok"><CheckCircle size={18} weight="fill" />Terminée</span>
                          ) : p ? (
                            <span className="text-sm text-muted tabular">{Math.min(p.step, p.total)} / {p.total}</span>
                          ) : (
                            <ArrowRight size={18} className="ml-auto text-faint" />
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
