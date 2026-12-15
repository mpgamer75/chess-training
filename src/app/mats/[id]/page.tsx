import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CONSTRUCTS } from '@/content/constructs';
import { MATES } from '@/content/mates';
import { MateClient } from '@/components/learn/MateClient';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: CONSTRUCTS.find((k) => k.id === id)?.name ?? MATES.find((m) => m.id === id)?.name ?? 'Mat' };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const k = CONSTRUCTS.find((x) => x.id === id);
  const m = MATES.find((x) => x.id === id);
  if (!k && !m) notFound();
  return <MateClient key={id} construct={k ?? null} pattern={m ?? null} />;
}
