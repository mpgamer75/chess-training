import type { Metadata } from 'next';
import { OpeningIndex } from '@/components/learn/OpeningIndex';

export const metadata: Metadata = { title: 'Ouvertures' };

export default function Page() {
  return <OpeningIndex />;
}
