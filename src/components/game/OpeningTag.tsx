'use client';
// Bandeau du nom de l'ouverture : code ECO, nom complet, lien vers le guide ou la ligne commentée.
import Link from 'next/link';
import { ArrowRight, BookOpenText } from '@phosphor-icons/react';
import type { OpeningInfo } from '@/lib/client/useOpening';
import { secVars } from '@/components/ui/sections';

export function OpeningTag({ opening, compact = false, newTab = false }: { opening: OpeningInfo | null; compact?: boolean; newTab?: boolean }) {
  if (compact) {
    return (
      <p className="flex h-9 items-center gap-2 overflow-hidden rounded-md border border-rule bg-sheet px-3 text-sm" aria-live="polite">
        <BookOpenText size={16} className="shrink-0" style={{ color: 'var(--sec-ouv)' }} aria-hidden />
        <span className="truncate font-medium">{opening ? opening.name : <span className="font-normal text-faint">Ouverture : joue un coup</span>}</span>
      </p>
    );
  }
  if (!opening) return null;
  return (
    <section aria-label="Ouverture" className="rounded-lg border border-rule bg-sheet p-3" style={secVars('ouv')}>
      <div className="flex items-start gap-3">
        <span className="sec-chip grid h-8 w-11 shrink-0 place-items-center rounded-md text-[13px] font-bold tabular">{opening.eco}</span>
        <div className="min-w-0" aria-live="polite">
          <p className="leading-snug font-semibold">{opening.family}</p>
          {opening.variation && <p className="text-sm text-muted first-letter:uppercase">{opening.variation}</p>}
          {opening.link && (
            <Link href={opening.link.href} target={newTab ? '_blank' : undefined} className="mt-1 inline-flex min-h-6 items-center gap-1 text-sm font-semibold hover:underline" style={{ color: 'var(--sec)' }}>
              {opening.link.label}<ArrowRight size={14} aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
