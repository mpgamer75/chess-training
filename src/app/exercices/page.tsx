import type { Metadata } from 'next';
import { PuzzleTrainer } from '@/components/learn/PuzzleTrainer';

export const metadata: Metadata = { title: 'Exercices' };

export default function Page() {
  return <PuzzleTrainer />;
}
