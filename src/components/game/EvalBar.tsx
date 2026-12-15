'use client';
import { formatEval, isMateScore, winp } from '@/lib/chess';

/** Barre d'évaluation verticale. `value` est côté Blancs, en centipions. */
export function EvalBar({ value, orientation = 'w', className = '' }: { value: number | null; orientation?: 'w' | 'b'; className?: string }) {
  const v = value ?? 0;
  const white = isMateScore(v) ? (v > 0 ? 100 : 0) : winp(v);
  const label = value == null ? '' : formatEval(v);
  const whiteOnBottom = orientation === 'w';
  return (
    <div className={`relative h-full w-full overflow-hidden rounded-[3px] bg-[#2b2f3a] ring-1 ring-rule-strong ${className}`} role="meter" aria-label="Évaluation" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(white)} aria-valuetext={label || 'inconnue'}>
      <div className="absolute inset-x-0 bg-[#f5f6f8] transition-[height] duration-300 ease-out" style={{ height: `${white}%`, [whiteOnBottom ? 'bottom' : 'top']: 0 }} />
      {label && (
        <span className={`absolute inset-x-0 text-center text-[9px] font-bold tabular sm:text-[10px] ${v >= 0 === whiteOnBottom ? 'bottom-1 text-[#2b2f3a]' : 'top-1 text-[#f5f6f8]'}`}>
          {label.replace('+', '')}
        </span>
      )}
    </div>
  );
}
