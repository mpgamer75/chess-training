import type { Metadata } from 'next';
import { GamesList } from '@/components/review/GamesList';

export const metadata: Metadata = { title: 'Mes parties' };

export default function Page() {
  return <GamesList />;
}
