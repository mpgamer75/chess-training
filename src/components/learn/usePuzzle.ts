'use client';
// Déroulé d'un exercice : le joueur joue, l'adversaire répond après 0,85 s, indices progressifs.
// Un coup qui mate est toujours accepté, et le premier coup accepte les alternatives déclarées.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { resolveFen, tryMove } from '@/lib/chess';
import type { BoardMove } from '@/components/board/Board';
import { playSound, soundForMove } from '@/lib/sound';

export type PuzzleState = 'play' | 'wrong' | 'solved' | 'shown';

const REPLY_MS = 850;

export function usePuzzle(fenRef: string, solution: string[], accept: string[] = []) {
  const [fen, setFen] = useState(() => resolveFen(fenRef));
  const [step, setStep] = useState(0);
  const [state, setState] = useState<PuzzleState>('play');
  const [last, setLast] = useState<[string, string] | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = resolveFen(fenRef);
  const player = new Chess(start).turn();

  const reset = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setFen(resolveFen(fenRef));
    setStep(0);
    setState('play');
    setLast(null);
    setHintLevel(0);
    setMistakes(0);
  }, [fenRef]);
  // Nouvel exercice : on repart de zéro.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => reset(), [reset, solution]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const expected = solution[step];
  const expectedMove = expected ? tryMove(new Chess(fen), expected) : null;

  const onMove = useCallback(
    (bm: BoardMove) => {
      if (state !== 'play' && state !== 'wrong') return;
      const c = new Chess(fen);
      const m = tryMove(c, { from: bm.from, to: bm.to, promotion: bm.promotion ?? 'q' });
      if (!m) return;
      const ok = m.san === expected || (step === 0 && accept.includes(m.san)) || c.isCheckmate();
      if (!ok) {
        setMistakes((x) => x + 1);
        setState('wrong');
        playSound('error');
        return;
      }
      soundForMove(m);
      setFen(c.fen());
      setLast([m.from, m.to]);
      setHintLevel(0);
      const next = step + 1;
      if (next >= solution.length || c.isCheckmate()) {
        setStep(solution.length);
        setState('solved');
        playSound('success');
        return;
      }
      setState('play');
      setStep(next);
      // Réponse de l'adversaire.
      timer.current = setTimeout(() => {
        const r = tryMove(c, solution[next]);
        if (!r) return;
        soundForMove(r);
        setFen(c.fen());
        setLast([r.from, r.to]);
        setStep(next + 1);
        if (next + 1 >= solution.length) {
          setState('solved');
          playSound('success');
        }
      }, REPLY_MS);
    },
    [fen, state, expected, step, accept, solution],
  );

  /** Montre la solution coup par coup jusqu'au bout. */
  const showSolution = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    const c = new Chess(fen);
    let i = step;
    setState('shown');
    const play = () => {
      if (i >= solution.length) return;
      const r = tryMove(c, solution[i]);
      if (!r) return;
      soundForMove(r);
      setFen(c.fen());
      setLast([r.from, r.to]);
      i++;
      setStep(i);
      if (i < solution.length) timer.current = setTimeout(play, REPLY_MS + 400);
    };
    play();
  }, [fen, step, solution]);

  const hint = useCallback(() => setHintLevel((h) => Math.min(h + 1, 3)), []);

  return {
    fen,
    player,
    state,
    step,
    last,
    mistakes,
    hintLevel,
    hint,
    /** Case à faire clignoter (niveau 2) et flèche (niveau 3). */
    hintSquare: hintLevel >= 2 && expectedMove ? expectedMove.from : null,
    hintArrow: hintLevel >= 3 && expectedMove ? ([expectedMove.from, expectedMove.to, 'g'] as [string, string, 'g']) : null,
    onMove,
    reset,
    showSolution,
    movable: (state === 'play' || state === 'wrong') && new Chess(fen).turn() === player ? player : null,
    progress: { done: Math.ceil(step / 2), total: Math.ceil(solution.length / 2) },
  };
}
