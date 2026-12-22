'use client';
// Lecture commentée d'une ligne (ouverture, partie célèbre) et mode entraînement : rejouer un camp.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Chess } from 'chess.js';
import type { Arrow } from '@/content/types';
import { Pause, Play, Student, BookOpen, CheckCircle, XCircle, Lightbulb } from '@phosphor-icons/react';
import { Board, type BoardMove } from '@/components/board/Board';
import { Stage } from '@/components/game/Stage';
import { Scoresheet } from '@/components/game/Scoresheet';
import { NavButtons } from '@/components/play/PlayClient';
import { useKeyNav } from '@/components/game/useKeyNav';
import { Button, Panel, Segmented } from '@/components/ui/controls';
import { fr, START_FEN, tryMove } from '@/lib/chess';
import { playSound, soundForMove } from '@/lib/sound';

const AUTOPLAY_MS = 1800;
const REPLY_MS = 850;

export interface LineViewerProps {
  title: string;
  subtitle?: string;
  moves: string[];
  notes: Record<string, string>;
  /** Camp que l'on rejoue en mode entraînement, et orientation par défaut. */
  side: 'w' | 'b';
  intro: React.ReactNode;
  trainLabel: string;
  result?: string;
  /** Texte affiché à la fin de l'entraînement. */
  trainDone?: string;
  /** Coups joués avant le début de la ligne : la lecture commence après eux. Tableau stable. */
  pre?: string[];
  /** Flèches montrées avant le premier coup. */
  arrows?: Arrow[];
  /** Appelé à la fin de l'entraînement, avec le nombre d'erreurs. */
  onTrained?: (errors: number) => void;
  /** Page parente, liée depuis le titre. */
  backHref?: string;
  footer?: React.ReactNode;
}
const NO_PRE: string[] = [];

export function LineViewer({ title, subtitle, moves: line, notes: lineNotes, side, intro, trainLabel, result, trainDone, pre = NO_PRE, arrows, onTrained, backHref, footer }: LineViewerProps) {
  // La ligne complète depuis la position initiale ; `base` est le premier demi-coup que l'on lit.
  const base = pre.length;
  const moves = useMemo(() => [...pre, ...line], [pre, line]);
  const noteAt = (i: number): string | undefined => lineNotes[String(i - base)];
  const [mode, setMode] = useState<'read' | 'train'>('read');
  const [ply, setPly] = useState(base);
  const [auto, setAuto] = useState(false);
  const [orientation, setOrientation] = useState<'w' | 'b'>(side);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [errors, setErrors] = useState(0);
  const missed = useRef(0);
  const [hint, setHint] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fens = useMemo(() => {
    const c = new Chess(START_FEN);
    const out = [{ fen: c.fen(), last: null as [string, string] | null, captured: false }];
    for (const s of moves) {
      const m = tryMove(c, s);
      if (!m) break;
      out.push({ fen: c.fen(), last: [m.from, m.to], captured: !!m.captured });
    }
    return out;
  }, [moves]);
  const total = fens.length - 1;

  const go = useCallback((p: number, withSound = true) => {
    const t = Math.max(base, Math.min(total, p));
    setPly((cur) => {
      if (withSound && t === cur + 1) {
        const m = tryMove(new Chess(fens[cur].fen), moves[cur]);
        if (m) soundForMove(m);
      }
      return t;
    });
  }, [total, fens, moves, base]);
  useKeyNav(ply, total, (p) => { if (mode === 'read') go(p); }, mode === 'read');

  useEffect(() => {
    if (!auto) return;
    if (ply >= total) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAuto(false);
      return;
    }
    const t = setTimeout(() => go(ply + 1), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [auto, ply, total, go]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const startTrain = () => {
    setMode('train');
    setAuto(false);
    setFeedback(null);
    setErrors(0);
    missed.current = 0;
    if (timer.current) clearTimeout(timer.current);
    setHint(false);
    setOrientation(side);
    // Si l'autre camp commence, son coup est joué d'abord.
    const firstIsMine = (new Chess(fens[base].fen).turn() === side);
    setPly(base);
    if (!firstIsMine) timer.current = setTimeout(() => go(base + 1), REPLY_MS);
  };

  /** Joue le coup attendu, puis la réponse ; prévient à la fin de la ligne. */
  const advance = () => {
    go(ply + 1);
    if (ply + 1 < total) timer.current = setTimeout(() => go(ply + 2), REPLY_MS);
    if (ply + 2 >= total) {
      playSound('success');
      onTrained?.(missed.current);
    }
  };

  const onTrainMove = (bm: BoardMove) => {
    if (ply >= total) return;
    const c = new Chess(fens[ply].fen);
    const m = tryMove(c, { from: bm.from, to: bm.to, promotion: bm.promotion ?? 'q' });
    if (!m) return;
    if (m.san !== moves[ply]) {
      setErrors((e) => e + 1);
      missed.current++;
      playSound('error');
      setFeedback({ ok: false, text: `${fr(m.san)} n'est pas le coup de la ligne. Essaie encore.` });
      return;
    }
    setHint(false);
    setFeedback({ ok: true, text: noteAt(ply) ?? `${fr(m.san)} : bien joué.` });
    advance();
  };

  const note = ply > base ? noteAt(ply - 1) : null;
  const turn = new Chess(fens[ply].fen).turn();
  const myTurn = mode === 'train' && ply < total && turn === side;
  const expected = myTurn ? tryMove(new Chess(fens[ply].fen), moves[ply]) : null;
  const finished = mode === 'train' && ply >= total;

  return (
    <Stage
      top={<div className="flex h-11 items-center justify-between gap-2"><span className="truncate font-semibold">{title}</span>{subtitle && (backHref ? <Link href={backHref} className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-muted hover:text-ink">{subtitle}</Link> : <span className="truncate text-sm text-muted">{subtitle}</span>)}</div>}
      board={
        <Board
          fen={fens[ply].fen}
          orientation={orientation}
          movable={myTurn ? side : null}
          onMove={onTrainMove}
          lastMove={fens[ply].last}
          hint={hint && expected ? expected.from : null}
          arrows={mode === 'read' && ply === base ? arrows : undefined}
          label={title}
        />
      }
      below={<div className="lg:hidden">{mode === 'read' && <NavButtons ply={ply - base} total={total - base} onNav={(p) => go(p + base)} />}</div>}
      panel={
        <>
          <Segmented label="Mode" value={mode} onChange={(v) => {
            // Les flèches du clavier doivent parcourir les coups, pas revenir au choix du mode.
            (document.activeElement as HTMLElement | null)?.blur();
            if (v  === 'train') return startTrain();
            setMode('read');
            setFeedback(null);
            if (timer.current) clearTimeout(timer.current);
          }} options={[{ value: 'read', label: <span className="inline-flex items-center gap-1.5"><BookOpen size={16} />Lecture</span> }, { value: 'train', label: <span className="inline-flex items-center gap-1.5"><Student size={16} />{trainLabel}</span> }]} className="w-full" />
          <Panel className="p-4">
            {mode === 'read' ? (
              ply === base ? <div className="grid gap-3 text-[15.5px] leading-relaxed">{intro}</div> : (
                <div aria-live="polite">
                  <p className="font-semibold tabular">{Math.ceil(ply / 2)}{ply % 2 ? '.' : '…'} {fr(moves[ply - 1])}</p>
                  <p className="mt-1 text-[15.5px] leading-relaxed text-muted">{note ?? 'Pas de commentaire sur ce coup.'}</p>
                </div>
              )
            ) : (
              <div className="grid gap-3" aria-live="polite">
                <p className="text-[15.5px]">{finished ? (trainDone ?? 'Ligne terminée.') : myTurn ? `À toi : joue le coup des ${side === 'w' ? 'Blancs' : 'Noirs'}.` : 'L\'adversaire joue…'}</p>
                {feedback && <p className={`flex gap-2 rounded-md px-3 py-2 text-[15px] ${feedback.ok ? 'bg-ok-tint' : 'bg-danger-tint text-danger'}`}>{feedback.ok ? <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-ok" /> : <XCircle size={18} weight="fill" className="mt-0.5 shrink-0" />}{feedback.text}</p>}
                {finished && <p className="font-semibold">{errors === 0 ? 'Sans faute.' : `${errors} erreur${errors > 1 ? 's' : ''}. Recommence pour la fixer.`}</p>}
                <div className="flex gap-2">
                  {myTurn && <Button size="sm" onClick={() => setHint(true)} disabled={hint}><Lightbulb size={16} />Indice</Button>}
                  {myTurn && <Button size="sm" variant="ghost" onClick={() => { setErrors((e) => e + 1); missed.current++; setFeedback({ ok: false, text: `Le coup était ${fr(moves[ply])}.` }); advance(); }}>Montrer le coup</Button>}
                  {finished && <Button size="sm" variant="primary" onClick={startTrain}>Recommencer</Button>}
                </div>
              </div>
            )}
          </Panel>
          <Scoresheet className="max-h-[300px] min-h-[180px] flex-1 lg:max-h-none" minRows={6} sans={mode === 'train' ? moves.slice(0, ply) : moves} current={ply} onSelect={(p) => mode === 'read' && go(p, false)} result={mode === 'read' || finished ? result : null} />
          {mode === 'read' && (
            <div className="hidden gap-2 lg:flex">
              <NavButtons ply={ply - base} total={total - base} onNav={(p) => go(p + base)} />
            </div>
          )}
          <div className="flex gap-2">
            {mode === 'read' && <Button className="flex-1" onClick={() => { if (ply >= total) setPly(base); setAuto((a) => !a); }}>{auto ? <><Pause size={18} />Pause</> : <><Play size={18} />Lecture automatique</>}</Button>}
            <Button onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}>Retourner</Button>
          </div>
          {footer}
        </>
      }
    />
  );
}
