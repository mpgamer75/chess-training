import type { Metadata } from 'next';
import { PuzzleTrainer } from '@/components/learn/PuzzleTrainer';

export const metadata: Metadata = { title: 'Exercices' };

// ?id=<exercice> ouvre cet exercice (exercice du jour) ; ?mode=erreurs ouvre l'onglet « Mes erreurs ».
export default async function Page({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const sp = await searchParams;
  const id = typeof sp.id === 'string' ? sp.id : undefined;
  const mode = sp.mode === 'erreurs' ? 'erreurs' : 'classes';
  return <PuzzleTrainer key={`${mode}:${id ?? ''}`} initialId={id} initialMode={mode} />;
}
