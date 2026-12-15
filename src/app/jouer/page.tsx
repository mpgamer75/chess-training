import type { Metadata } from 'next';
import { PlayClient } from '@/components/play/PlayClient';

export const metadata: Metadata = { title: 'Jouer' };

export default function Page() {
  return <PlayClient />;
}
