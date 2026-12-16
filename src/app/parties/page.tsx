import { SectionBand } from '@/components/ui/SectionBand';
import { Trophy as TrophyIcon } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GAMES } from '@/content/games';

export const metadata: Metadata = { title: 'Parties célèbres' };

export default function Page() {
  return (
    <div className="mx-auto max-w-[1520px] px-4 py-6 lg:px-8 lg:py-7">
      <SectionBand section="parties" icon={TrophyIcon} title="Parties célèbres" lead="Des chefs-d'œuvre commentés coup par coup. En mode « Devine le coup », tu joues le camp du vainqueur." />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {GAMES.map((g) => (
          <li key={g.id}>
            <Link href={`/parties/${g.id}`} className="grid h-full gap-1 rounded-lg border border-rule bg-sheet p-4 transition-colors hover:border-ink">
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">{g.name}</span>
                <span className="shrink-0 rounded-[3px] border border-ink px-1.5 text-[13px] font-bold text-ink tabular">{g.res}</span>
              </span>
              <span className="text-sm text-muted">{g.w} contre {g.b}</span>
              <span className="text-sm text-faint">{g.ev} · {Math.ceil(g.moves.split(' ').length / 2)} coups</span>
              <span className="mt-1 line-clamp-3 text-[15px]">{g.sum}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
