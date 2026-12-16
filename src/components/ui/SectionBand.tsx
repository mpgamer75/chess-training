// En-tête de page : bandeau teinté de la couleur de la section, icône pleine, motif d'échiquier qui s'efface.
import type { Icon } from '@phosphor-icons/react';
import { secVars, type Section } from './sections';

export function SectionBand({ section, icon: I, title, lead, children }: { section: Section; icon: Icon; title: string; lead?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="section-band mb-6 px-5 py-5 sm:px-6 sm:py-6" style={secVars(section)}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-start gap-4">
          <span className="sec-chip grid h-12 w-12 shrink-0 place-items-center rounded-lg" aria-hidden>
            <I size={26} weight="fill" />
          </span>
          <div className="min-w-0 max-w-[68ch]">
            <h1 className="text-[26px] leading-tight font-bold sm:text-[30px]">{title}</h1>
            {lead && <p className="mt-1 text-[15px] text-muted">{lead}</p>}
          </div>
        </div>
        {children}
      </div>
    </header>
  );
}
