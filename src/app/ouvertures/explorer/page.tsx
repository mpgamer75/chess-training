import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ExplorerClient } from '@/components/learn/ExplorerClient';

export const metadata: Metadata = { title: 'Explorateur d\'ouvertures' };

export default function Page() {
  return (
    <Suspense>
      <ExplorerClient />
    </Suspense>
  );
}
