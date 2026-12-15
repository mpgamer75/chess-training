import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PlayClient } from '@/components/play/PlayClient';

export const metadata: Metadata = { title: 'Jouer' };

export default function Page() {
  return (
    <Suspense>
      <PlayClient />
    </Suspense>
  );
}
