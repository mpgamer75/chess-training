import { SectionBand } from '@/components/ui/SectionBand';
import { Crosshair as CrosshairIcon } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CONSTRUCTS } from '@/content/constructs';
import { MATES } from '@/content/mates';

export const metadata: Metadata = { title: 'Mats' };

const lvl = (n: number) => ['Facile', 'Moyen', 'Difficile'][Math.min(2, n - 1)];

export default function Page() {
  return (
    <div className="mx-auto max-w-[1520px] px-4 py-6 lg:px-8 lg:py-7">
      <SectionBand section="mats" icon={CrosshairIcon} title="Mats" lead="Les mats qui arrivent vraiment en partie. D'abord construits depuis le premier coup, pour voir comment on y tombe ; puis les motifs à reconnaître en un coup d'œil." />
      <section aria-labelledby="c">
        <h2 id="c" className="text-xl font-bold">Construits depuis le premier coup</h2>
        <p className="mb-3 text-muted">Regarde la partie arriver au mat, trouve le coup final, puis retiens les signes qui l&apos;annoncent.</p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {CONSTRUCTS.map((k) => (
            <li key={k.id}>
              <Link href={`/mats/${k.id}`} className="grid h-full gap-1 rounded-lg border border-rule bg-sheet p-4 hover:border-ink">
                <span className="font-semibold">{k.name}</span>
                <span className="text-sm text-muted">{k.open}</span>
                <span className="mt-1 line-clamp-2 text-[15px]">{k.desc}</span>
                <span className="mt-1 text-[13px] font-medium text-muted">{lvl(k.lvl)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="m" className="mt-10">
        <h2 id="m" className="text-xl font-bold">Motifs et finales</h2>
        <p className="mb-3 text-muted">Chaque motif part de la position critique : à toi de trouver le mat.</p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {MATES.map((m) => (
            <li key={m.id}>
              <Link href={`/mats/${m.id}`} className="flex h-full items-center justify-between gap-3 rounded-lg border border-rule bg-sheet px-4 py-3 hover:border-ink">
                <span className="font-semibold">{m.name}</span>
                <span className="shrink-0 text-[13px] text-muted">{lvl(m.lvl)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
