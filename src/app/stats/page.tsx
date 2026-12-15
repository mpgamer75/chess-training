import type { Metadata } from 'next';
import { ProgressClient } from '@/components/stats/ProgressClient';

export const metadata: Metadata = { title: 'Progrès' };

export default function Page() {
  return <ProgressClient />;
}
