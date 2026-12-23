import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PrecisionClient } from '@/components/review/PrecisionClient';

export const metadata: Metadata = { title: "Précision d'une partie" };

export default function Page() {
  return (
    <Suspense>
      <PrecisionClient />
    </Suspense>
  );
}
