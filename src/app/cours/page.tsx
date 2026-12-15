import type { Metadata } from 'next';
import { CourseIndex } from '@/components/learn/CourseIndex';

export const metadata: Metadata = { title: 'Cours' };

export default function Page() {
  return <CourseIndex />;
}
