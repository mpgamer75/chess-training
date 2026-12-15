import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ReviewClient } from '@/components/review/ReviewClient';

export const metadata: Metadata = { title: 'Revue de partie' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <ReviewClient id={id} />
    </Suspense>
  );
}
