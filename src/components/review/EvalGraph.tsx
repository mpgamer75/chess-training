'use client';
// Graphique d'évaluation d'une partie : aire des Blancs (chances de gain), clic = aller au coup,
// réticule et bulle au survol, pastilles sur les coups marquants (avec leur symbole).
import { useMemo, useRef, useState } from 'react';
import { formatEval, fr, moveNumber, START_FEN, winp } from '@/lib/chess';
import { GRADES, type Analysis } from '@/lib/review';

const W = 600;
const H = 120;

export function EvalGraph({ analysis, sans, current, onSelect, startFen = START_FEN }: { analysis: Analysis; startFen?: string; sans: string[]; current: number; onSelect: (ply: number) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const n = analysis.evals.length;
  const x = (i: number) => (n <= 1 ? 0 : (i / (n - 1)) * W);
  const y = (v: number) => H - (winp(v) / 100) * H;
  const area = useMemo(() => {
    const pts = analysis.evals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
    return `M0,${H} L${pts.join(' L')} L${W},${H} Z`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis.evals]);
  const marks = analysis.plies
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => ['brill', 'great', 'miss', 'blun', 'mist'].includes(p.k));

  const plyAt = (clientX: number) => {
    const r = svg.current!.getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, Math.round(((clientX - r.left) / r.width) * (n - 1))));
  };
  const h = hover ?? null;
  const tip = h != null ? { ply: h, v: analysis.evals[h], san: h > 0 ? sans[h - 1] : null, k: h > 0 ? analysis.plies[h - 1]?.k : null } : null;

  return (
    <figure className="relative m-0">
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="block h-[110px] w-full cursor-pointer touch-none rounded-[3px] bg-[#2b2f3a]"
        role="img"
        aria-label={`Graphique d'évaluation, ${n - 1} demi-coups. Clique pour aller à un coup.`}
        onPointerMove={(e) => setHover(plyAt(e.clientX))}
        onPointerLeave={() => setHover(null)}
        onPointerDown={(e) => onSelect(plyAt(e.clientX))}
      >
        <path d={area} fill="#eef0f4" />
        <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#8a93a8" strokeWidth={1} vectorEffect="non-scaling-stroke" strokeDasharray="3 3" />
        <line x1={x(current)} x2={x(current)} y1={0} y2={H} stroke="var(--ink-fill)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        {h != null && <line x1={x(h)} x2={x(h)} y1={0} y2={H} stroke="#8a93a8" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
      </svg>
      {/* Pastilles en HTML pour garder des cercles ronds malgré l'étirement du SVG */}
      <div className="pointer-events-none absolute inset-0">
        {marks.map(({ p, i }) => (
          <span key={i} className="absolute grid h-[14px] w-[14px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[8px] font-black text-white ring-2 ring-[#2b2f3a]"
            style={{ left: `${(x(i + 1) / W) * 100}%`, top: `${(y(analysis.evals[i + 1]) / H) * 100}%`, background: GRADES[p.k].color }}>
            {GRADES[p.k].symbol.length <= 2 ? GRADES[p.k].symbol : ''}
          </span>
        ))}
      </div>
      {tip && (
        <div className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md border border-rule bg-sheet px-2.5 py-1.5 text-sm whitespace-nowrap shadow-lift"
          style={{ left: `${Math.min(88, Math.max(12, (x(tip.ply) / W) * 100))}%` }}>
          <span className="font-semibold tabular">{tip.ply === 0 ? 'Départ' : `${moveNumber(startFen, tip.ply - 1)} ${fr(tip.san!)}`}</span>
          <span className="ml-2 text-muted tabular">{formatEval(tip.v)}</span>
          {tip.k && (
            <span className="ml-2 inline-flex items-center gap-1 font-semibold">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: GRADES[tip.k].color }} />
              {GRADES[tip.k].name}
            </span>
          )}
        </div>
      )}
      <figcaption className="sr-only">Aire claire : chances de gain des Blancs. Ligne pointillée : égalité.</figcaption>
    </figure>
  );
}
