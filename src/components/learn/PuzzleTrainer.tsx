'use client';
// Exercices : un exercice adapté à ton classement, thème au choix, série en cours et meilleure série.
// Onglet « Mes erreurs » : les positions ratées dans tes parties, en répétition espacée.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Fire, Trophy } from '@phosphor-icons/react';
import { EXERCISES, type Exercise } from '@/content/exercises';
import { Board } from '@/components/board/Board';
import { SparkLayer } from '@/components/game/SparkLayer';
import { Button, Panel, Segmented } from '@/components/ui/controls';
import { MistakesDrill } from './MistakesDrill';
import { usePuzzle } from './usePuzzle';
import { PuzzleFeedback } from './LessonPlayer';
import { useProgress } from '@/lib/client/progress';

const THEMES = ['Tous', ...Array.from(new Set(EXERCISES.map((e) => e.theme)))];

function choose(list: Exercise[], rating: number, seen: Record<string, { solved: boolean }>, skip?: string) {
  const fresh = list.filter((e) => !seen[e.id]?.solved && e.id !== skip);
  const pool = fresh.length ? fresh : list.filter((e) => e.id !== skip);
  // Le plus proche de ton classement, avec un peu de hasard parmi les cinq plus proches.
  const near = [...pool].sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating)).slice(0, 5);
  return near[Math.floor(Math.random() * near.length)] ?? list[0];
}

export type TrainerMode = 'classes' | 'erreurs';

export function PuzzleTrainer({ initialId, initialMode = 'classes' }: { initialId?: string; initialMode?: TrainerMode }) {
  const [mode, setMode] = useState<TrainerMode>(initialMode);
  const modeSwitch = <Segmented className="w-full" label="Type d'exercices" value={mode} onChange={setMode} options={[{ value: 'classes', label: 'Exercices classés' }, { value: 'erreurs', label: 'Mes erreurs' }]} />;
  if (mode === 'erreurs') return <MistakesDrill modeSwitch={modeSwitch} />;
  return <RatedTrainer initialId={initialId} modeSwitch={modeSwitch} />;
}

function RatedTrainer({ initialId, modeSwitch }: { initialId?: string; modeSwitch: React.ReactNode }) {
  const { progress, puzzleResult } = useProgress();
  const [theme, setTheme] = useState('Tous');
  const [current, setCurrent] = useState<Exercise | null>(null);
  const list = useMemo(() => (theme === 'Tous' ? EXERCISES : EXERCISES.filter((e) => e.theme === theme)), [theme]);
  const ratingRef = useRef(progress.puzzleRating);
  useEffect(() => {
    ratingRef.current = progress.puzzleRating;
  }, [progress.puzzleRating]);
  // Exercice demandé par l'adresse (?id=, exercice du jour), seulement pour le premier.
  const wantedRef = useRef(initialId);

  const nextPuzzle = useCallback(() => setCurrent((c) => choose(list, ratingRef.current, progress.puzzles, c?.id)), [list, progress.puzzles]);
  // Premier exercice (et changement de thème).
  useEffect(() => {
    const wanted = wantedRef.current ? EXERCISES.find((e) => e.id === wantedRef.current) : undefined;
    wantedRef.current = undefined;
    setCurrent(wanted ?? choose(list, ratingRef.current, {}, undefined));
  }, [list]);

  if (!current) return null;
  return <PuzzleView key={current.id} ex={current} onNext={nextPuzzle} theme={theme} setTheme={setTheme} modeSwitch={modeSwitch} rating={progress.puzzleRating} streak={progress.streak} best={progress.bestStreak} solvedCount={Object.values(progress.puzzles).filter((p) => p.solved).length} onResult={(ok) => puzzleResult(current.id, current.rating, ok)} />;
}

function PuzzleView({ ex, onNext, theme, setTheme, modeSwitch, rating, streak, best, solvedCount, onResult }: { ex: Exercise; onNext: () => void; theme: string; setTheme: (t: string) => void; modeSwitch: React.ReactNode; rating: number; streak: number; best: number; solvedCount: number; onResult: (ok: boolean) => void }) {
  const p = usePuzzle(ex.fen, ex.solution, ex.accept);
  const reported = useRef(false);
  const [delta, setDelta] = useState<number | null>(null);
  const before = useRef(rating);
  useEffect(() => {
    if (reported.current) return;
    if (p.state === 'solved' && p.mistakes === 0 && p.hintLevel === 0) { reported.current = true; onResult(true); }
    else if (p.state === 'wrong' || p.state === 'shown' || p.hintLevel > 0) { reported.current = true; onResult(false); }
  }, [p.state, p.mistakes, p.hintLevel, onResult]);
  useEffect(() => {
    if (reported.current && rating !== before.current) setDelta(rating - before.current);
  }, [rating]);
  const done = p.state === 'solved' || p.state === 'shown';
  return (
    <div className="mx-auto grid w-full gap-4 lg:grid-cols-[minmax(0,auto)_clamp(340px,27vw,460px)] lg:justify-center lg:gap-5 lg:px-5 lg:py-2.5">
      <div className="mx-auto w-full lg:w-[min(calc(100dvh-20px),calc(100vw-76px-clamp(340px,27vw,460px)-60px))]">
        <SparkLayer fire={p.state === 'solved'}>
          <Board fen={p.fen} orientation={p.player} movable={p.movable} onMove={p.onMove} lastMove={p.last} hint={p.hintSquare} arrows={p.hintArrow ? [p.hintArrow] : []} label="Exercice" />
        </SparkLayer>
      </div>
      <aside className="flex flex-col gap-3 px-3 pb-8 lg:px-0">
        {modeSwitch}
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Classement" value={rating} extra={delta != null ? <span className={delta >= 0 ? 'text-ok' : 'text-danger'}>{delta >= 0 ? '+' : ''}{delta}</span> : null} />
          <Stat label="Série" value={streak} icon={<Fire size={16} weight="fill" className="text-ink" />} />
          <Stat label="Record" value={best} icon={<Trophy size={16} weight="fill" className="text-ink" />} />
        </div>
        <Panel className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-sm text-muted">
            <span className="rounded-[3px] bg-sheet-2 px-1.5 py-0.5 font-semibold">{ex.theme}</span>
            <span className="tabular">Difficulté {ex.rating}</span>
          </div>
          <PuzzleFeedback goal={ex.goal} hints={[ex.hint]} explain={ex.explain} p={p} />
          {done && <p className="mt-3 text-[13px] text-faint">{ex.source}</p>}
        </Panel>
        <Button variant={done ? 'primary' : 'secondary'} size="lg" onClick={onNext}>{done ? 'Exercice suivant' : 'Passer cet exercice'}<ArrowRight size={18} /></Button>
        <label className="grid gap-1.5 text-sm font-semibold text-muted">
          Thème
          <select value={theme} onChange={(e) => setTheme(e.target.value)} className="h-11 rounded-md border border-rule-strong bg-sheet px-3 text-[15px] font-medium text-text accent-[var(--ink-fill)] outline-none focus:border-ink">
            {THEMES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <p className="text-sm text-muted">{solvedCount} exercice{solvedCount > 1 ? 's' : ''} résolu{solvedCount > 1 ? 's' : ''} sur {EXERCISES.length}. Seule la première tentative compte pour le classement ; un indice compte comme un échec.</p>
      </aside>
    </div>
  );
}

function Stat({ label, value, extra, icon }: { label: string; value: number; extra?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-rule bg-sheet px-3 py-2">
      <p className="flex items-center gap-1 text-[12px] font-semibold text-muted">{icon}{label}</p>
      <p className="text-xl font-bold tabular">{value} <span className="text-sm font-semibold">{extra}</span></p>
    </div>
  );
}
