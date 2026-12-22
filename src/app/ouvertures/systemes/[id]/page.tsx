import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findGuide } from '@/content/guides';
import { GuideClient } from '@/components/learn/GuideClient';

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  return { title: findGuide(id)?.name ?? 'Système' };
}

export default async function Page({ params }: P) {
  const { id } = await params;
  const guide = findGuide(id);
  if (!guide) notFound();
  return <GuideClient guide={guide} />;
}
