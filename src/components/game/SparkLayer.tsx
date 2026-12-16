'use client';
// Étincelles de réussite (reactbits ClickSpark) : une gerbe au centre de l'échiquier quand `fire` passe à vrai.
// Jamais au clic : seulement pour récompenser (exercice résolu, partie gagnée).
import { useEffect, useRef } from 'react';
import ClickSpark, { type ClickSparkHandle } from '@/components/reactbits/ClickSpark';

const COLORS = ['#2340b0', '#187a52', '#9f4706', '#b42a63', '#6741c0', '#f2d65c'];

export function SparkLayer({ fire, children }: { fire: boolean; children: React.ReactNode }) {
  const ref = useRef<ClickSparkHandle>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!fire) return;
    const w = wrap.current?.getBoundingClientRect();
    if (!w) return;
    ref.current?.spark(w.width / 2, w.height / 2);
    const t = setTimeout(() => {
      ref.current?.spark(w.width * 0.3, w.height * 0.35);
      ref.current?.spark(w.width * 0.7, w.height * 0.4);
    }, 160);
    return () => clearTimeout(t);
  }, [fire]);
  return (
    <div ref={wrap}>
      <ClickSpark ref={ref} onDemand sparkColor={COLORS} sparkCount={14} sparkRadius={90} sparkSize={14} duration={700} shape="star" layer="front">
        {children}
      </ClickSpark>
    </div>
  );
}
