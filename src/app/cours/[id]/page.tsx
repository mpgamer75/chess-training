import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LESSONS } from '@/content/lessons';
import { LessonPlayer } from '@/components/learn/LessonPlayer';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const l = LESSONS.find((x) => x.id === id);
  return { title: l ? l.title : 'Leçon' };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const i = LESSONS.findIndex((x) => x.id === id);
  if (i < 0) notFound();
  const next = LESSONS[i + 1] ? { id: LESSONS[i + 1].id, title: LESSONS[i + 1].title } : null;
  return <LessonPlayer key={id} lesson={LESSONS[i]} next={next} />;
}
