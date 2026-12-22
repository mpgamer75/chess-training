import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OPENINGS } from '@/content/openings';
import { LineViewer } from '@/components/learn/LineViewer';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: OPENINGS.find((o) => o.id === id)?.name ?? 'Ouverture' };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = OPENINGS.find((x) => x.id === id);
  if (!o) notFound();
  return (
    <LineViewer
      key={o.id}
      title={o.name}
      subtitle={`Ouvertures, ${o.eco}`}
      moves={o.moves.split(' ')}
      notes={o.notes}
      side={o.side}
      backHref="/ouvertures"
      trainLabel="Rejoue la ligne"
      trainDone="Tu connais la ligne. Rejoue-la demain pour la garder."
      intro={
        <>
          <p>{o.idea}</p>
          <ul className="grid gap-1.5 text-muted">
            {o.plans.map((p, i) => <li key={i} className="border-l-2 border-rule-strong pl-3">{p}</li>)}
          </ul>
          <p className="text-sm text-muted">Avance coup par coup avec les flèches, ou lance la lecture.</p>
        </>
      }
      footer={o.cat !== 'piege' && (
        <Link href={`/jouer?ouverture=${o.id}`} className="inline-flex h-12 items-center justify-center rounded-md border border-rule-strong bg-sheet px-4 font-semibold hover:border-ink hover:text-ink">Jouer cette ouverture contre un bot</Link>
      )}
    />
  );
}
