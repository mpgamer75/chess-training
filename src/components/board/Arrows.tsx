'use client';
// Flèches en SVG (viewBox 8 × 8). Les flèches de cavalier sont tracées en L, comme sur chess.com.
import { memo } from 'react';
import type { Arrow, ArrowColor } from '@/content/types';
import { squareXY, type Orientation } from './geometry';

const COLOR: Record<ArrowColor, string> = { r: 'var(--arrow-r)', g: 'var(--arrow-g)', b: 'var(--arrow-b)', y: 'var(--arrow-y)' };

function path(a: Arrow, o: Orientation) {
  const p = squareXY(a[0], o);
  const q = squareXY(a[1], o);
  const x1 = p.x + 0.5, y1 = p.y + 0.5, x2 = q.x + 0.5, y2 = q.y + 0.5;
  const dx = x2 - x1, dy = y2 - y1;
  const knight = (Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1);
  const head = 0.42;
  const shaft = 0.16;
  // Le coude part dans la direction la plus longue d'abord.
  const pts: [number, number][] = knight ? (Math.abs(dy) > Math.abs(dx) ? [[x1, y1], [x1, y2], [x2, y2]] : [[x1, y1], [x2, y1], [x2, y2]]) : [[x1, y1], [x2, y2]];
  const [ax, ay] = pts[pts.length - 2];
  const len = Math.hypot(x2 - ax, y2 - ay);
  const ux = (x2 - ax) / len, uy = (y2 - ay) / len;
  // Départ légèrement décalé du centre, pointe qui s'arrête avant le centre de la case d'arrivée.
  const start = pts[0];
  const [sx, sy] = pts.length === 2 ? [start[0] + ux * 0.28, start[1] + uy * 0.28] : (() => {
    const [bx, by] = pts[1];
    const l = Math.hypot(bx - start[0], by - start[1]);
    return [start[0] + ((bx - start[0]) / l) * 0.28, start[1] + ((by - start[1]) / l) * 0.28];
  })();
  const tipX = x2 - ux * 0.08, tipY = y2 - uy * 0.08;
  const baseX = tipX - ux * head, baseY = tipY - uy * head;
  const line = pts.length === 2 ? `M${sx},${sy} L${baseX},${baseY}` : `M${sx},${sy} L${pts[1][0]},${pts[1][1]} L${baseX},${baseY}`;
  const nx = -uy, ny = ux;
  const tri = `M${tipX},${tipY} L${baseX + nx * 0.3},${baseY + ny * 0.3} L${baseX - nx * 0.3},${baseY - ny * 0.3} Z`;
  return { line, tri, shaft };
}

export const Arrows = memo(function Arrows({ arrows, orientation }: { arrows: Arrow[]; orientation: Orientation }) {
  if (!arrows.length) return null;
  return (
    <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full" viewBox="0 0 8 8" aria-hidden>
      {arrows.map((a, i) => {
        const { line, tri, shaft } = path(a, orientation);
        const c = COLOR[a[2] ?? 'g'];
        return (
          <g key={`${a[0]}${a[1]}${i}`} opacity={0.82}>
            <path d={line} stroke={c} strokeWidth={shaft} fill="none" strokeLinejoin="round" />
            <path d={tri} fill={c} />
          </g>
        );
      })}
    </svg>
  );
});
