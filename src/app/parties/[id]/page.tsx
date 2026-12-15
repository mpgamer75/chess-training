import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GAMES } from '@/content/games';
import { LineViewer } from '@/components/learn/LineViewer';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: GAMES.find((g) => g.id === id)?.name ?? 'Partie' };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const g = GAMES.find((x) => x.id === id);
  if (!g) notFound();
  const side = g.res === '0-1' ? 'b' : 'w';
  return (
    <LineViewer
      key={g.id}
      title={g.name}
      subtitle={g.ev}
      moves={g.moves.split(' ')}
      notes={g.notes}
      side={side}
      result={g.res}
      trainLabel="Devine le coup"
      trainDone={`Fin de la partie. Tu as joué les coups de ${side === 'w' ? g.w : g.b}.`}
      intro={
        <>
          <p className="font-semibold">{g.w} contre {g.b}</p>
          <p>{g.sum}</p>
          <p className="text-sm text-muted">Avance coup par coup avec les flèches, ou lance la lecture.</p>
        </>
      }
    />
  );
}
