'use client';
// L'échiquier. Reproduit les réflexes chess.com : clic ou glisser, points des coups légaux, prémouvements en chaîne,
// flèches au clic droit (Maj vert, Alt bleu, Ctrl jaune), cases marquées, choix de promotion, clic gauche qui efface.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Arrow, ArrowColor } from '@/content/types';
import { GRADES, type Grade } from '@/lib/review';
import { checkSquare, FILES, isLight, legalTargets, piecesFromFen, premoveTargets, squareXY, xyToSquare, type BoardPiece, type Orientation } from './geometry';
import { Arrows } from './Arrows';
import { useSettings } from '@/lib/client/settings';

export interface BoardMove {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface BoardProps {
  fen: string;
  orientation?: Orientation;
  /** Camp que l'utilisateur peut jouer maintenant. */
  movable?: 'w' | 'b' | 'both' | null;
  /** Camp autorisé à prémouvoir quand ce n'est pas son tour. */
  premoveColor?: 'w' | 'b' | null;
  premoves?: BoardMove[];
  onMove?: (m: BoardMove) => void;
  onPremove?: (m: BoardMove) => void;
  onCancelPremoves?: () => void;
  lastMove?: [string, string] | null;
  /** Flèches imposées (moteur, leçon). */
  arrows?: Arrow[];
  /** Cases entourées (leçon). */
  marks?: string[];
  badge?: { square: string; grade: Grade } | null;
  /** Case à signaler (indice). */
  hint?: string | null;
  /** Par défaut : réglage de l'utilisateur. */
  coordinates?: boolean;
  /** Sur écran tactile : le doigt dessine des flèches au lieu de jouer. */
  arrowMode?: boolean;
  animate?: boolean;
  label?: string;
}

const MARK_COLOR: Record<ArrowColor, string> = { r: 'var(--mark-r)', g: 'var(--mark-g)', b: 'var(--mark-b)', y: 'var(--mark-y)' };
const ANIM_MS = 200;

function modColor(e: { shiftKey: boolean; altKey: boolean; ctrlKey: boolean; metaKey: boolean }): ArrowColor {
  if (e.shiftKey) return 'g';
  if (e.altKey) return 'b';
  if (e.ctrlKey || e.metaKey) return 'y';
  return 'r';
}

export function Board({
  fen,
  orientation = 'w',
  movable = null,
  premoveColor = null,
  premoves = [],
  onMove,
  onPremove,
  onCancelPremoves,
  lastMove,
  arrows = [],
  marks = [],
  badge,
  hint,
  coordinates,
  arrowMode = false,
  animate,
  label = 'Échiquier',
}: BoardProps) {
  const { settings } = useSettings();
  coordinates ??= settings.coordinates;
  animate ??= settings.animation;
  const root = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLImageElement>(null);
  const pieces = useMemo(() => piecesFromFen(fen), [fen]);
  const turn = (fen.split(' ')[1] ?? 'w') as 'w' | 'b';
  const [selected, setSelected] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [userArrows, setUserArrows] = useState<Arrow[]>([]);
  const [userMarks, setUserMarks] = useState<{ sq: string; c: ArrowColor }[]>([]);
  const [promo, setPromo] = useState<{ from: string; to: string; color: 'w' | 'b'; pre: boolean } | null>(null);
  const [rightFrom, setRightFrom] = useState<string | null>(null);
  const gesture = useRef<{ id: number; from: string; x: number; y: number; active: boolean; wasSelected: boolean; size: number; left: number; top: number } | null>(null);
  const skipAnim = useRef<string | null>(null);

  // Mode de la pièce touchée : coup légal ou prémouvement.
  const modeFor = useCallback(
    (p: BoardPiece | undefined): 'legal' | 'pre' | null => {
      if (!p) return null;
      if ((movable === 'both' || movable === turn) && p.color === turn) return 'legal';
      if (premoveColor && p.color === premoveColor && turn !== premoveColor) return 'pre';
      return null;
    },
    [movable, turn, premoveColor],
  );

  const targets = useMemo(() => {
    if (!selected) return [] as { to: string; capture: boolean; promo: boolean }[];
    const mode = modeFor(pieces.get(selected));
    if (mode === 'legal') return legalTargets(fen, selected);
    if (mode === 'pre') return premoveTargets(pieces, selected).map((to) => ({ to, capture: !!pieces.get(to), promo: false }));
    return [];
  }, [selected, fen, pieces, modeFor]);

  // Jouer un coup efface flèches, marques et sélection (comme chess.com).
  const prevFen = useRef(fen);
  useEffect(() => {
    if (prevFen.current === fen) return;
    prevFen.current = fen;
    setUserArrows([]);
    setUserMarks([]);
    setSelected((s) => (s && pieces.get(s) && modeFor(pieces.get(s)) ? s : null));
    setPromo(null);
  }, [fen, pieces, modeFor]);

  // Échap annule prémouvements et sélection.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setSelected(null);
      setPromo(null);
      if (premoves.length) onCancelPremoves?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [premoves.length, onCancelPremoves]);

  /* ---------- Animation des pièces (Web Animations, interruptible) ---------- */
  const prevPieces = useRef<Map<string, BoardPiece>>(pieces);
  const prevOrientation = useRef(orientation);
  useLayoutEffect(() => {
    const before = prevPieces.current;
    prevPieces.current = pieces;
    const flipped = prevOrientation.current !== orientation;
    prevOrientation.current = orientation;
    const el = root.current;
    if (!el || !animate || flipped || before === pieces) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const vanished = [...before].filter(([sq, p]) => {
      const n = pieces.get(sq);
      return !n || n.type !== p.type || n.color !== p.color;
    });
    const appeared = [...pieces].filter(([sq, p]) => {
      const o = before.get(sq);
      return !o || o.type !== p.type || o.color !== p.color;
    });
    if (appeared.length > 4) return; // changement de position complet : pas d'animation
    const used = new Set<string>();
    for (const [to, p] of appeared) {
      if (to === skipAnim.current) continue;
      let best: string | null = null;
      let dist = 99;
      for (const [from, q] of vanished) {
        if (used.has(from)) continue;
        // Une promotion fait apparaître une pièce là où un pion a disparu.
        const same = q.color === p.color && (q.type === p.type || (q.type === 'p' && (to[1] === '8' || to[1] === '1')));
        if (!same) continue;
        const a = squareXY(from, orientation);
        const b = squareXY(to, orientation);
        const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
        if (d < dist) {
          dist = d;
          best = from;
        }
      }
      if (!best) continue;
      used.add(best);
      const node = el.querySelector<HTMLElement>(`[data-piece-sq="${to}"]`);
      if (!node) continue;
      const a = squareXY(best, orientation);
      const b = squareXY(to, orientation);
      node.getAnimations().forEach((x) => x.cancel());
      node.animate(
        [{ translate: `${(a.x - b.x) * 100}% ${(a.y - b.y) * 100}%` }, { translate: '0% 0%' }],
        { duration: ANIM_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
    }
    skipAnim.current = null;
  }, [pieces, orientation, animate]);

  /* ---------- Saisie ---------- */
  const squareAt = useCallback(
    (clientX: number, clientY: number) => {
      const r = root.current!.getBoundingClientRect();
      const x = Math.floor(((clientX - r.left) / r.width) * 8);
      const y = Math.floor(((clientY - r.top) / r.height) * 8);
      return xyToSquare(x, y, orientation);
    },
    [orientation],
  );

  const commit = useCallback(
    (from: string, to: string, viaDrag: boolean) => {
      const p = pieces.get(from);
      const mode = modeFor(p);
      const t = targets.find((x) => x.to === to);
      if (!p || !mode || !t) return false;
      const promoRank = p.type === 'p' && (to[1] === '8' || to[1] === '1');
      if (viaDrag) skipAnim.current = to;
      if (mode === 'pre') {
        // Prémouvement d'une promotion : dame automatiquement, comme chess.com.
        onPremove?.({ from, to, promotion: promoRank ? 'q' : undefined });
        setSelected(null);
        return true;
      }
      if (promoRank && t.promo && settings.autoQueen) {
        onMove?.({ from, to, promotion: 'q' });
        setSelected(null);
        return true;
      }
      if (promoRank && t.promo) {
        setPromo({ from, to, color: p.color, pre: false });
        return true;
      }
      onMove?.({ from, to });
      setSelected(null);
      return true;
    },
    [pieces, modeFor, targets, onMove, onPremove, settings.autoQueen],
  );

  const placeGhost = (clientX: number, clientY: number) => {
    const g = gesture.current;
    const img = ghost.current;
    if (!g || !img) return;
    img.style.transform = `translate(${clientX - g.left - g.size / 2}px, ${clientY - g.top - g.size / 2}px)`;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (promo) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq) return;
    const right = e.button === 2 || (arrowMode && e.pointerType !== 'mouse');
    if (right) {
      e.preventDefault();
      setRightFrom(sq);
      root.current?.setPointerCapture(e.pointerId);
      // Le clic droit annule les prémouvements et la sélection.
      if (premoves.length) onCancelPremoves?.();
      setSelected(null);
      return;
    }
    if (e.button !== 0) return;
    setUserArrows([]);
    setUserMarks([]);
    if (selected && sq !== selected && targets.some((t) => t.to === sq)) {
      commit(selected, sq, false);
      return;
    }
    const p = pieces.get(sq);
    if (!modeFor(p)) {
      setSelected(null);
      return;
    }
    const r = root.current!.getBoundingClientRect();
    gesture.current = { id: e.pointerId, from: sq, x: e.clientX, y: e.clientY, active: false, wasSelected: selected === sq, size: r.width / 8, left: r.left, top: r.top };
    root.current!.setPointerCapture(e.pointerId);
    setSelected(sq);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (rightFrom) {
      const sq = squareAt(e.clientX, e.clientY);
      if (sq !== hover) setHover(sq);
      return;
    }
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.active) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 4) return;
      g.active = true;
      setDragFrom(g.from);
    }
    placeGhost(e.clientX, e.clientY);
    const sq = squareAt(e.clientX, e.clientY);
    if (sq !== hover) setHover(sq);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (rightFrom) {
      const to = squareAt(e.clientX, e.clientY);
      const c = modColor(e);
      if (to === rightFrom) {
        setUserMarks((m) => (m.some((x) => x.sq === to && x.c === c) ? m.filter((x) => x.sq !== to) : [...m.filter((x) => x.sq !== to), { sq: to, c }]));
      } else if (to) {
        setUserArrows((a) => {
          const exists = a.findIndex((x) => x[0] === rightFrom && x[1] === to);
          if (exists >= 0 && a[exists][2] === c) return a.filter((_, i) => i !== exists);
          return [...a.filter((x) => !(x[0] === rightFrom && x[1] === to)), [rightFrom, to, c]];
        });
      }
      setRightFrom(null);
      setHover(null);
      return;
    }
    const g = gesture.current;
    gesture.current = null;
    if (!g || g.id !== e.pointerId) return;
    if (g.active) {
      const to = squareAt(e.clientX, e.clientY);
      setDragFrom(null);
      setHover(null);
      if (to && to !== g.from) commit(g.from, to, true);
      return;
    }
    // Clic sur la pièce déjà sélectionnée : on la désélectionne.
    if (g.wasSelected) setSelected(null);
  };

  const onPointerCancel = () => {
    gesture.current = null;
    setDragFrom(null);
    setRightFrom(null);
    setHover(null);
  };

  /* ---------- Rendu ---------- */
  const check = useMemo(() => checkSquare(fen), [fen]);
  const preSquares = useMemo(() => new Set(premoves.flatMap((m) => [m.from, m.to])), [premoves]);
  const allArrows = useMemo(() => [...arrows, ...userArrows, ...(rightFrom && hover && hover !== rightFrom ? [[rightFrom, hover, 'r'] as Arrow] : [])], [arrows, userArrows, rightFrom, hover]);
  const pos = (sq: string) => {
    const { x, y } = squareXY(sq, orientation);
    return { left: `${x * 12.5}%`, top: `${y * 12.5}%` };
  };
  const dragPiece = dragFrom ? pieces.get(dragFrom) : null;

  return (
    <div
      ref={root}
      role="grid"
      aria-label={label}
      className="board relative aspect-square w-full touch-none select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onContextMenu={(e) => e.preventDefault()}
      data-orientation={orientation}
    >
      {/* Cases surlignées */}
      {lastMove?.map((sq) => <div key={'lm' + sq} className="hl hl-last" style={pos(sq)} data-light={isLight(sq)} />)}
      {[...preSquares].map((sq) => <div key={'pm' + sq} className="hl hl-pre" style={pos(sq)} />)}
      {selected && <div className="hl hl-sel" style={pos(selected)} />}
      {check && <div className="hl hl-check" style={pos(check)} />}
      {userMarks.map((m) => <div key={'um' + m.sq} className="hl" style={{ ...pos(m.sq), background: MARK_COLOR[m.c] }} />)}
      {hover && dragFrom && <div className="hl hl-hover" style={pos(hover)} />}
      {hint && <div className="hl hl-hint" style={pos(hint)} />}

      {coordinates && <Coordinates orientation={orientation} />}

      {/* Pièces */}
      {[...pieces].map(([sq, p]) => (
        <img
          key={sq + p.color + p.type}
          data-piece-sq={sq}
          src={`/pieces/${p.color}${p.type.toUpperCase()}.svg`}
          alt=""
          draggable={false}
          className="piece"
          style={{ ...pos(sq), opacity: sq === dragFrom ? 0.3 : undefined }}
        />
      ))}

      {/* Coups possibles */}
      {settings.legalDots && targets.map((t) => (
        <div key={'t' + t.to} className={t.capture ? 'target target-capture' : 'target'} style={pos(t.to)} />
      ))}

      {/* Cercles de leçon */}
      {marks.map((sq) => <div key={'mk' + sq} className="ring" style={pos(sq)} />)}

      <Arrows arrows={allArrows} orientation={orientation} />

      {badge && (
        <div className="badge" style={{ ...pos(badge.square), ['--badge' as string]: GRADES[badge.grade].color }} aria-label={GRADES[badge.grade].name}>
          <span>{GRADES[badge.grade].symbol}</span>
        </div>
      )}

      {dragPiece && (
        <img ref={ghost} src={`/pieces/${dragPiece.color}${dragPiece.type.toUpperCase()}.svg`} alt="" draggable={false} className="ghost" style={{ width: '12.5%', height: '12.5%' }} />
      )}

      {promo && (
        <PromotionPicker
          to={promo.to}
          color={promo.color}
          orientation={orientation}
          onPick={(piece) => {
            onMove?.({ from: promo.from, to: promo.to, promotion: piece });
            setPromo(null);
            setSelected(null);
          }}
          onCancel={() => setPromo(null)}
        />
      )}
    </div>
  );
}

function Coordinates({ orientation }: { orientation: Orientation }) {
  const files = orientation === 'w' ? FILES.split('') : FILES.split('').reverse();
  const ranks = orientation === 'w' ? ['8', '7', '6', '5', '4', '3', '2', '1'] : ['1', '2', '3', '4', '5', '6', '7', '8'];
  return (
    <>
      {ranks.map((r, i) => (
        <span key={'r' + r} className="coord coord-rank" data-light={isLight(files[0] + r)} style={{ top: `${i * 12.5}%`, left: 0 }}>
          {r}
        </span>
      ))}
      {files.map((f, i) => (
        <span key={'f' + f} className="coord coord-file" data-light={isLight(f + ranks[7])} style={{ left: `${i * 12.5}%`, bottom: 0 }}>
          {f}
        </span>
      ))}
    </>
  );
}

function PromotionPicker({ to, color, orientation, onPick, onCancel }: { to: string; color: 'w' | 'b'; orientation: Orientation; onPick: (p: 'q' | 'r' | 'b' | 'n') => void; onCancel: () => void }) {
  const { x, y } = squareXY(to, orientation);
  const down = y === 0;
  const choices: ('q' | 'n' | 'r' | 'b')[] = ['q', 'n', 'r', 'b'];
  const names = { q: 'Dame', n: 'Cavalier', r: 'Tour', b: 'Fou' };
  return (
    <div className="absolute inset-0 z-30" onPointerDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onCancel(); }}>
      <div className="promo" role="dialog" aria-label="Choisis la pièce de promotion" style={{ left: `${x * 12.5}%`, top: down ? 0 : undefined, bottom: down ? undefined : 0, flexDirection: down ? 'column' : 'column-reverse' }}>
        {choices.map((c) => (
          <button key={c} type="button" className="promo-btn" aria-label={names[c]} onPointerDown={(e) => { e.stopPropagation(); onPick(c); }}>
            <img src={`/pieces/${color}${c.toUpperCase()}.svg`} alt="" draggable={false} />
          </button>
        ))}
      </div>
    </div>
  );
}
