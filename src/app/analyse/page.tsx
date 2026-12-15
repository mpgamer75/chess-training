import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AnalysisClient } from '@/components/analysis/AnalysisClient';

export const metadata: Metadata = { title: 'Analyse' };

export default function Page() {
  return (
    <Suspense>
      <AnalysisClient />
    </Suspense>
  );
}
