'use client';
// Lecteur de leçon : une étape à la fois (théorie, démonstration commentée, question, exercice, pratique).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Chess } from 'chess.js';
import { ArrowLeft, ArrowRight, CaretLeft, CaretRight, CheckCircle, Lightbulb, Play, Pause, ArrowCounterClockwise, Eye, XCircle, GraduationCap } from '@phosphor-icons/react';
import type { Lesson, LessonStep } from '@/content/types';
import { Board, type BoardMove } from '@/components/board/Board';
import { SparkLayer } from '@/components/game/SparkLayer';
import { Button, Panel } from '@/components/ui/controls';
import { RichText } from './RichText';
import { usePuzzle } from './usePuzzle';
import { resolveFen, tryMove, fr, uciToMove } from '@/lib/chess';
import { soundForMove, playSound } from '@/lib/sound';
import { useProgress } from '@/lib/client/progress';
import { getEngine } from '@/lib/engine/browser';

const AUTOPLAY_MS = 1800;

export function LessonPlayer({ lesson, next }: { lesson: Lesson; next?: { id: string; title: string } | null }) {
  const [idx, setIdx] = useState(0);
  const { lessonStep, progress } = useProgress();
  const step = lesson.steps[idx];
  const total = lesson.steps.length;
  const saved = progress.lessons[lesson.id];
  const [stepDone, setStepDone] = useState<boolean[]>(() => lesson.steps.map((s) => s.kind === 'text' || s.kind === 'demo'));
  // Étapes déjà réussies lors d'une visite précédente (la progression est lue après le montage).
  const savedKey = (saved?.solved ?? []).join(',');
  useEffect(() => {
    if (!savedKey) return;
    const ids = savedKey.split(',').map(Number);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStepDone((d) => (ids.every((i) => d[i] !== false) ? d : d.map((v, k) => v || ids.includes(k))));
  }, [savedKey]);
  const markDone = useCallback((i: number) => setStepDone((d) => (d[i] ? d : d.map((v, k) => (k === i ? true : v)))), []);
  const allSolved = stepDone.every(Boolean);
  const solvedKey = stepDone.map((d, i) => (d && lesson.steps[i].kind !== 'text' && lesson.steps[i].kind !== 'demo' ? i : -1)).filter((i) => i >= 0).join(',');
  useEffect(() => {
    lessonStep(lesson.id, idx + 1, total, allSolved, solvedKey ? solvedKey.split(',').map(Number) : []);
  }, [idx, lesson.id, total, lessonStep, allSolved, solvedKey]);
  const finished = idx === total - 1 && allSolved;
  const firstOpen = stepDone.findIndex((d) => !d);
  const openCount = stepDone.filter((d) => !d).length;

  const go = (i: number) => {
    setIdx(Math.max(0, Math.min(total - 1, i)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const layout = (board: React.ReactNode, panel: React.ReactNode) => (
    <div className="mx-auto grid w-full gap-4 lg:grid-cols-[minmax(0,auto)_clamp(360px,30vw,520px)] lg:justify-center lg:gap-5 lg:px-5 lg:py-2.5">
      <div className="mx-auto w-full lg:w-[min(calc(100dvh-20px),calc(100vw-76px-clamp(360px,30vw,520px)-60px))]">{board}</div>
      <aside className="flex flex-col gap-3 px-3 pb-8 lg:sticky lg:top-5 lg:px-0">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Link href="/cours" className="inline-flex items-center gap-1 rounded-md py-1 pr-2 font-medium hover:text-ink"><ArrowLeft size={16} />Cours</Link>
          <span aria-hidden>/</span>
          <span>{lesson.unit}</span>
        </div>
        <div>
          <h1 className="text-[24px] leading-tight font-bold">{lesson.title}</h1>
          <p className="mt-1 text-[15px] text-muted">{lesson.summary}</p>
        </div>
        {/* Progression : une case par étape */}
        <ol className="flex gap-1" aria-label={`Étape ${idx + 1} sur ${total}`}>
          {lesson.steps.map((s, i) => (
            <li key={i} className="flex-1">
              <button type="button" onClick={() => go(i)} aria-label={`Étape ${i + 1} : ${s.title}`} aria-current={i === idx ? 'step' : undefined}
                className={`block h-2 w-full rounded-full transition-colors ${i === idx ? 'bg-ink-fill' : stepDone[i] ? 'bg-ink/45' : 'bg-rule'}`} />
            </li>
          ))}
        </ol>
        <Panel className="p-4 sm:p-5">
          <h2 className="flex items-baseline justify-between gap-3 text-lg font-semibold">{step.title}<span className="shrink-0 text-sm font-medium text-muted tabular">{idx + 1} / {total}</span></h2>
          {panel}
        </Panel>
        <div className="flex gap-2">
          <Button onClick={() => go(idx - 1)} disabled={idx === 0} className="flex-1"><CaretLeft size={18} />Précédent</Button>
          {idx < total - 1 ? (
            <Button variant={stepDone[idx] ? 'primary' : 'secondary'} onClick={() => go(idx + 1)} className="flex-1">{stepDone[idx] ? 'Suivant' : 'Passer'}<CaretRight size={18} /></Button>
          ) : next ? (
            <Link href={`/cours/${next.id}`} className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md px-4 font-semibold ${finished ? 'bg-ink-fill text-on-ink hover:bg-ink-hover' : 'border border-rule-strong bg-sheet hover:border-ink'}`}>Leçon suivante<ArrowRight size={18} /></Link>
          ) : (
            <Link href="/cours" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-ink-fill px-4 font-semibold text-on-ink"><GraduationCap size={18} />Retour au cours</Link>
          )}
        </div>
        {finished && (
          <p className="flex items-center gap-2 rounded-md bg-ok-tint px-3 py-2 font-medium text-ok" role="status"><CheckCircle size={20} weight="fill" />Leçon terminée.{next ? ` Suivante : ${next.title}.` : ''}</p>
        )}
        {idx === total - 1 && !allSolved && firstOpen >= 0 && (
          <p className="rounded-md bg-sheet-2 px-3 py-2 text-[15px]" role="status">
            {openCount === 1 ? 'Il reste une étape à réussir' : `Il reste ${openCount} étapes à réussir`} pour terminer la leçon.{' '}
            <button type="button" onClick={() => go(firstOpen)} className="font-semibold text-ink underline underline-offset-2">Aller à l&apos;étape {firstOpen + 1}</button>
          </p>
        )}
      </aside>
    </div>
  );

  return <StepView key={idx} step={step} onDone={() => markDone(idx)} layout={layout} />;
}

type Layout = (board: React.ReactNode, panel: React.ReactNode) => React.ReactNode;

/** Une étape : son propre état, rendu dans l'échiquier et dans le panneau. */
function StepView({ step, onDone, layout }: { step: LessonStep; onDone: () => void; layout: Layout }) {
  switch (step.kind) {
    case 'text':
      return layout(
        <Board fen={resolveFen(step.fen ?? 'start')} arrows={step.arrows} marks={step.marks} label="Illustration" />,
        <div className="mt-2 grid gap-3 text-[15.5px] leading-relaxed text-muted">{step.body.map((p, i) => <RichText key={i} text={p} />)}</div>,
      );
    case 'quiz':
      return layout(<Board fen={resolveFen(step.fen ?? 'start')} arrows={step.arrows} label="Position de la question" />, <QuizPanel step={step} onDone={onDone} />);
    case 'demo':
      return <DemoStepView step={step} layout={layout} />;
    case 'puzzle':
      return <PuzzleStepView step={step} onDone={onDone} layout={layout} />;
    default:
      return <PracticeStepView step={step} onDone={onDone} layout={layout} />;
  }
}

/* ---------- Démonstration ---------- */
type DemoStep = Extract<LessonStep, { kind: 'demo' }>;
function DemoStepView({ step, layout }: { step: DemoStep; layout: Layout }) {
  const [k, setK] = useState(0);
  const [auto, setAuto] = useState(false);
  const fens = useMemo(() => {
    const c = new Chess(resolveFen(step.fen));
    const out = [{ fen: c.fen(), last: null as [string, string] | null }];
    for (const m of step.moves) {
      const r = tryMove(c, m.san);
      if (!r) break;
      out.push({ fen: c.fen(), last: [r.from, r.to] });
    }
    return out;
  }, [step]);
  const kRef = useRef(k);
  useEffect(() => {
    kRef.current = k;
  }, [k]);
  const goTo = useCallback((n: number) => {
    const t = Math.max(0, Math.min(fens.length - 1, n));
    if (t > kRef.current) {
      const r = tryMove(new Chess(fens[t - 1].fen), step.moves[t - 1].san);
      if (r) soundForMove(r);
    }
    setK(t);
  }, [fens, step.moves]);
  useEffect(() => {
    if (!auto) return;
    if (k >= fens.length - 1) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAuto(false);
      return;
    }
    const t = setTimeout(() => goTo(k + 1), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [auto, k, fens.length, goTo]);
  const cur = step.moves[k - 1];
  const first = new Chess(resolveFen(step.fen));
  const moveNo = (i: number) => {
    const ply = i + (first.turn() === 'b' ? 1 : 0);
    return `${first.moveNumber() + Math.floor(ply / 2)}${ply % 2 ? '…' : '.'}`;
  };
  return layout(
    <Board fen={fens[k].fen} orientation={step.orientation} lastMove={fens[k].last} arrows={k === 0 ? step.arrows : cur?.arrows} marks={k === 0 ? step.marks : cur?.marks} label="Démonstration" />,
    <div className="mt-2 grid gap-3">
      <p className="text-[15.5px] leading-relaxed" aria-live="polite">
        {k === 0 ? step.intro : <><strong className="font-semibold tabular">{moveNo(k - 1)} {fr(cur.san)}</strong> {cur.say}</>}
      </p>
      <div className="flex flex-wrap gap-1">
        {step.moves.map((m, i) => (
          <button key={i} type="button" onClick={() => goTo(i + 1)} className={`h-8 rounded-[3px] px-2 text-sm font-medium tabular ${k === i + 1 ? 'bg-ink-fill text-on-ink' : i < k ? 'bg-ink-tint' : 'bg-sheet-2 hover:bg-ink-tint'}`}>
            {moveNo(i)} {fr(m.san)}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => goTo(k - 1)} disabled={k === 0} aria-label="Coup précédent"><CaretLeft size={16} /></Button>
        <Button size="sm" variant="primary" onClick={() => goTo(k + 1)} disabled={k >= fens.length - 1}>Coup suivant<CaretRight size={16} /></Button>
        <Button size="sm" onClick={() => { if (k >= fens.length - 1) goTo(0); setAuto((a) => !a); }}>{auto ? <><Pause size={16} />Pause</> : <><Play size={16} />Lecture</>}</Button>
        <Button size="sm" variant="ghost" onClick={() => { setAuto(false); goTo(0); }} aria-label="Recommencer"><ArrowCounterClockwise size={16} /></Button>
      </div>
    </div>,
  );
}

/* ---------- Question ---------- */
function QuizPanel({ step, onDone }: { step: Extract<LessonStep, { kind: 'quiz' }>; onDone: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked != null && step.options[picked].correct;
  return (
    <div className="mt-2 grid gap-3">
      <RichText text={step.question} className="text-[15.5px] leading-relaxed" />
      <div className="grid gap-2" role="radiogroup" aria-label="Réponses">
        {step.options.map((o, i) => {
          const state = picked == null ? 'idle' : o.correct ? 'right' : i === picked ? 'wrong' : 'idle';
          return (
            <button key={i} type="button" role="radio" aria-checked={picked === i} disabled={right}
              onClick={() => { setPicked(i); if (o.correct) { playSound('success'); onDone(); } else playSound('error'); }}
              className={`flex min-h-11 items-start gap-2 rounded-md border px-3 py-2.5 text-left text-[15px] transition-colors ${state === 'right' ? 'border-ok bg-ok-tint' : state === 'wrong' ? 'border-danger bg-danger-tint' : 'border-rule-strong bg-sheet hover:border-ink'}`}>
              {state === 'right' ? <CheckCircle size={20} weight="fill" className="mt-px shrink-0 text-ok" /> : state === 'wrong' ? <XCircle size={20} weight="fill" className="mt-px shrink-0 text-danger" /> : <span className="mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border-2 border-rule-strong" />}
              <span>{o.text}</span>
            </button>
          );
        })}
      </div>
      {picked != null && <RichText text={step.options[picked].why} className={`rounded-md px-3 py-2 text-[15px] ${right ? 'bg-ok-tint' : 'bg-danger-tint'}`} />}
      {picked != null && !right && <p className="text-sm text-muted">Essaie une autre réponse.</p>}
    </div>
  );
}

/* ---------- Exercice ---------- */
type PuzzleStepT = Extract<LessonStep, { kind: 'puzzle' }>;
function PuzzleStepView({ step, onDone, layout }: { step: PuzzleStepT; onDone: () => void; layout: Layout }) {
  const p = usePuzzle(step.fen, step.solution, step.accept);
  useEffect(() => {
    if (p.state === 'solved') onDone();
  }, [p.state, onDone]);
  return layout(
    <SparkLayer fire={p.state === 'solved'}>
      <Board fen={p.fen} orientation={p.player} movable={p.movable} onMove={p.onMove} lastMove={p.last} hint={p.hintSquare} arrows={p.hintArrow ? [p.hintArrow] : []} label="Exercice" />
    </SparkLayer>,
    <PuzzleFeedback goal={step.goal} hints={step.hints} explain={step.explain} p={p} />,
  );
}

export function PuzzleFeedback({ goal, hints, explain, p }: { goal: string; hints: string[]; explain: string; p: ReturnType<typeof usePuzzle> }) {
  const side = p.player === 'w' ? 'Les Blancs jouent' : 'Les Noirs jouent';
  return (
    <div className="mt-2 grid gap-3">
      <p className="text-[15.5px] leading-relaxed"><span className="font-semibold">{side}.</span> {goal}</p>
      {p.state === 'wrong' && <p role="alert" className="flex items-center gap-2 rounded-md bg-danger-tint px-3 py-2 text-[15px] text-danger"><XCircle size={18} weight="fill" />Ce n&apos;est pas le bon coup. Essaie encore.</p>}
      {p.state === 'solved' && <div role="status" className="rounded-md bg-ok-tint px-3 py-2"><p className="flex items-center gap-2 font-semibold text-ok"><CheckCircle size={18} weight="fill" />Bien joué !</p><RichText text={explain} className="mt-1 text-[15px]" /></div>}
      {p.state === 'shown' && <div className="rounded-md bg-sheet-2 px-3 py-2"><p className="font-semibold">Solution</p><RichText text={explain} className="mt-1 text-[15px]" /></div>}
      {(p.state === 'play' || p.state === 'wrong') && p.hintLevel > 0 && (
        <ul className="grid gap-1.5">
          {hints.slice(0, p.hintLevel).map((h, i) => <li key={i} className="flex gap-2 rounded-md bg-carbon-y/25 px-3 py-2 text-[15px]"><Lightbulb size={18} className="mt-0.5 shrink-0" />{h}</li>)}
          {p.hintLevel >= 2 && <li className="text-sm text-muted">{p.hintLevel === 2 ? 'La pièce à jouer clignote.' : 'La flèche montre le coup.'}</li>}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {(p.state === 'play' || p.state === 'wrong') && (
          <>
            <Button size="sm" onClick={p.hint} disabled={p.hintLevel >= 3}><Lightbulb size={16} />{p.hintLevel === 0 ? 'Indice' : 'Autre indice'}</Button>
            <Button size="sm" variant="ghost" onClick={p.showSolution}><Eye size={16} />Voir la solution</Button>
          </>
        )}
        {p.state !== 'play' && <Button size="sm" variant="ghost" onClick={p.reset}><ArrowCounterClockwise size={16} />Recommencer</Button>}
      </div>
    </div>
  );
}

/* ---------- Pratique contre Stockfish ---------- */
type PracticeStepT = Extract<LessonStep, { kind: 'practice' }>;
interface PracticeState { fen: string; last: [string, string] | null; moves: number; status: 'play' | 'won' | 'lost' | 'drawn'; msg: string | null; thinking: boolean }
function initPractice(step: PracticeStepT): PracticeState {
  return { fen: resolveFen(step.fen), last: null, moves: 0, status: 'play', msg: null, thinking: false };
}
function PracticeStepView({ step, onDone, layout }: { step: PracticeStepT; onDone: () => void; layout: Layout }) {
  const [s, setS] = useState<PracticeState>(() => initPractice(step));
  const player = new Chess(resolveFen(step.fen)).turn();
  const judge = (c: Chess, moves: number, promoted: boolean): Pick<PracticeState, 'status' | 'msg'> => {
    const youMove = c.turn() === player;
    if (c.isCheckmate()) return youMove ? { status: 'lost', msg: "Tu es mat. Recommence et garde ton roi à l'abri." } : { status: 'won', msg: 'Échec et mat. Bravo !' };
    if (c.isDraw()) {
      if (step.win === 'draw' || step.win === 'hold') return { status: 'won', msg: 'Nulle obtenue : objectif atteint.' };
      return { status: 'drawn', msg: c.isStalemate() ? "Pat ! Le roi adverse n'avait plus de coup. Laisse-lui toujours une case." : 'Partie nulle. Recommence.' };
    }
    if (step.win === 'promote' && promoted) return { status: 'won', msg: 'Le pion est promu. Objectif atteint.' };
    if (step.win === 'hold' && step.maxMoves && moves >= step.maxMoves) return { status: 'won', msg: `Tu as tenu ${step.maxMoves} coups. Objectif atteint.` };
    if (step.win === 'mate' && step.maxMoves && moves >= step.maxMoves && youMove) return { status: 'lost', msg: `Plus de ${step.maxMoves} coups : recommence en suivant la méthode.` };
    return { status: 'play', msg: null };
  };
  const onMove = async (bm: BoardMove) => {
    if (s.status !== 'play' || s.thinking) return;
    const c = new Chess(s.fen);
    const m = tryMove(c, bm);
    if (!m) return;
    soundForMove(m);
    const moves = s.moves + 1;
    let j = judge(c, moves, !!m.promotion);
    setS({ fen: c.fen(), last: [m.from, m.to], moves, ...j, thinking: j.status === 'play' });
    if (j.status !== 'play') {
      if (j.status === 'won') onDone();
      return;
    }
    const r = await getEngine().search(c.fen(), { movetime: 700 });
    const reply = r.best ? tryMove(c, uciToMove(r.best)) : null;
    if (!reply) return setS({ fen: c.fen(), last: [m.from, m.to], moves, ...j, thinking: false });
    soundForMove(reply);
    j = judge(c, moves, false);
    setS({ fen: c.fen(), last: [reply.from, reply.to], moves, ...j, thinking: false });
    if (j.status === 'won') onDone();
  };
  return layout(
    <Board fen={s.fen} orientation={player} movable={s.status === 'play' && !s.thinking ? player : null} onMove={onMove} lastMove={s.last} label="Pratique contre l'ordinateur" />,
    <div className="mt-2 grid gap-3">
      <p className="text-[15.5px] leading-relaxed">{step.goal}</p>
      <p className="text-sm text-muted">Stockfish 19 défend à pleine force. Coups joués : <span className="font-semibold tabular">{s.moves}{step.maxMoves ? ` / ${step.maxMoves}` : ''}</span></p>
      {s.thinking && <p className="text-sm text-muted" aria-live="polite">L&apos;ordinateur réfléchit…</p>}
      {s.msg && <p role="status" className={`rounded-md px-3 py-2 text-[15px] font-medium ${s.status === 'won' ? 'bg-ok-tint text-ok' : 'bg-danger-tint text-danger'}`}>{s.msg}</p>}
      {step.tips.length > 0 && (
        <ul className="grid gap-1.5">{step.tips.map((t, i) => <li key={i} className="flex gap-2 text-[15px]"><Lightbulb size={18} className="mt-0.5 shrink-0 text-muted" /><RichText text={t} /></li>)}</ul>
      )}
      <div><Button size="sm" onClick={() => setS(initPractice(step))}><ArrowCounterClockwise size={16} />Recommencer</Button></div>
    </div>,
  );
}
