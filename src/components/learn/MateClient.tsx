'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Chess } from 'chess.js';
import { ArrowLeft, CheckSquare } from '@phosphor-icons/react';
import type { ConstructedMate, MatePattern } from '@/content/types';
import { GAMES } from '@/content/games';
import { Board } from '@/components/board/Board';
import { Stage } from '@/components/game/Stage';
import { NavButtons } from '@/components/play/PlayClient';
import { useKeyNav } from '@/components/game/useKeyNav';
import { Button, Panel, Segmented } from '@/components/ui/controls';
import { fr, START_FEN, tryMove } from '@/lib/chess';
import { usePuzzle } from './usePuzzle';
import { PuzzleFeedback } from './LessonPlayer';
import { soundForMove } from '@/lib/sound';

type Phase = 'build' | 'solve' | 'recog';

export function MateClient({ construct, pattern }: { construct: ConstructedMate | null; pattern: MatePattern | null }) {
  const pre = useMemo(() => (construct ? (construct.game ? GAMES.find((g) => g.id === construct.game)!.moves.split(' ').slice(0, construct.cut) : construct.pre!.split(' ')) : []), [construct]);
  const notes = useMemo(() => construct?.notes ?? (construct?.game ? GAMES.find((g) => g.id === construct.game)!.notes : {}), [construct]);
  const fens = useMemo(() => {
    const c = new Chess(START_FEN);
    const out = [{ fen: c.fen(), last: null as [string, string] | null }];
    for (const s of pre) {
      const m = tryMove(c, s);
      if (!m) break;
      out.push({ fen: c.fen(), last: [m.from, m.to] });
    }
    return out;
  }, [pre]);
  const [phase, setPhase] = useState<Phase>(construct ? 'build' : 'solve');
  const [ply, setPly] = useState(0);
  const puzzleFen = construct ? fens[fens.length - 1].fen : pattern!.fen;
  const sol = construct ? construct.sol : pattern!.sol;
  const p = usePuzzle(puzzleFen, sol);
  const total = fens.length - 1;
  const go = (t: number) => {
    const n = Math.max(0, Math.min(total, t));
    if (n === ply + 1) {
      const m = tryMove(new Chess(fens[ply].fen), pre[ply]);
      if (m) soundForMove(m);
    }
    setPly(n);
  };
  useKeyNav(ply, total, go, phase === 'build');
  const name = construct?.name ?? pattern!.name;
  const desc = construct?.desc ?? pattern!.desc;
  const orientation = new Chess(puzzleFen).turn();

  const board =
    phase === 'build' ? (
      <Board fen={fens[ply].fen} orientation={orientation} lastMove={fens[ply].last} label={name} />
    ) : (
      <Board fen={p.fen} orientation={p.player} movable={phase === 'solve' ? p.movable : null} onMove={p.onMove} lastMove={p.last} hint={p.hintSquare} arrows={p.hintArrow ? [p.hintArrow] : []} label={name} />
    );

  return (
    <Stage
      top={<div className="flex h-11 items-center gap-2"><Link href="/mats" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Mats</Link><span className="truncate font-semibold">{name}</span></div>}
      board={board}
      below={phase === 'build' ? <div className="lg:hidden"><NavButtons ply={ply} total={total} onNav={go} /></div> : undefined}
      panel={
        <>
          {construct && (
            <Segmented label="Étape" value={phase} onChange={setPhase} className="w-full" options={[{ value: 'build', label: 'Construction' }, { value: 'solve', label: 'À toi' }, { value: 'recog', label: 'Reconnaître' }]} />
          )}
          <Panel className="p-4">
            <h1 className="text-lg font-bold">{name}</h1>
            {construct && <p className="text-sm text-muted">{construct.open}</p>}
            {phase === 'build' && (
              <div className="mt-2 grid gap-3">
                {ply === 0 ? <p className="text-[15.5px] leading-relaxed">{desc}</p> : (
                  <div aria-live="polite">
                    <p className="font-semibold tabular">{Math.ceil(ply / 2)}{ply % 2 ? '.' : '…'} {fr(pre[ply - 1])}</p>
                    <p className="text-[15.5px] leading-relaxed text-muted">{notes[String(ply - 1)] ?? 'Coup normal de développement.'}</p>
                  </div>
                )}
                <div className="hidden lg:block"><NavButtons ply={ply} total={total} onNav={go} /></div>
                {ply === total && <Button variant="primary" onClick={() => setPhase('solve')}>À toi de trouver le mat</Button>}
              </div>
            )}
            {phase === 'solve' && (
              <>
                {!construct && <p className="mt-2 text-[15.5px] leading-relaxed text-muted">{desc}</p>}
                <PuzzleFeedback goal={sol.length === 1 ? 'Mat en un coup.' : `Trouve la suite gagnante (${Math.ceil(sol.length / 2)} coups).`} hints={construct ? construct.recog : [desc.split('.')[0] + '.']} explain={desc} p={p} />
                {construct && p.state === 'solved' && <Button className="mt-3" onClick={() => setPhase('recog')}>Les signes à reconnaître</Button>}
              </>
            )}
            {phase === 'recog' && construct && (
              <ul className="mt-3 grid gap-2">
                {construct.recog.map((r, i) => <li key={i} className="flex gap-2 text-[15.5px]"><CheckSquare size={20} className="mt-0.5 shrink-0 text-ink" />{r}</li>)}
              </ul>
            )}
          </Panel>
        </>
      }
    />
  );
}
