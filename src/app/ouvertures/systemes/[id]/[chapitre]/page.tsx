import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findGuide } from '@/content/guides';
import { ChapterClient } from '@/components/learn/ChapterClient';

type P = { params: Promise<{ id: string; chapitre: string }> };
async function find(params: P['params']) {
  const { id, chapitre } = await params;
  const guide = findGuide(id);
  const chapter = guide?.chapters.find((c) => c.id === chapitre);
  return guide && chapter ? { guide, chapter } : null;
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const f = await find(params);
  return { title: f ? `${f.chapter.title} (${f.guide.name})` : 'Système' };
}

export default async function Page({ params }: P) {
  const f = await find(params);
  if (!f) notFound();
  return <ChapterClient key={f.chapter.id} guide={f.guide} chapter={f.chapter} />;
}
