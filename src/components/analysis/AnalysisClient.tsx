'use client';
// Analyse libre : on joue les deux camps, Stockfish 19 analyse en continu (3 lignes).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Chess } from 'chess.js';
import { ArrowsClockwise, ArrowCounterClockwise, Copy, FolderOpen, Pause, Play, Check, Robot, Target } from '@phosphor-icons/react';
import Link from 'next/link';
import { Board, type BoardMove } from '@/components/board/Board';
import { Stage } from '@/components/game/Stage';
import { EvalBar } from '@/components/game/EvalBar';
import { Scoresheet } from '@/components/game/Scoresheet';
import { NavButtons } from '@/components/play/PlayClient';
import { useKeyNav } from '@/components/game/useKeyNav';
import { Button, Panel } from '@/components/ui/controls';
import { getAnalysisEngine } from '@/lib/engine/browser';
import type { EngineLine } from '@/lib/engine/uci';
import { formatEval, fr, lineToWhite, START_FEN, terminalEval, tryMove } from '@/lib/chess';
import { pvSans } from '@/lib/explain';
import { soundForMove } from '@/lib/sound';
import { useOpening } from '@/lib/client/useOpening';
import { OpeningTag } from '@/components/game/OpeningTag';
import { gameFromMoves, parseGames, withOpening } from '@/lib/importGames';
import { writeDraft } from '@/lib/client/draft';
import type { NewGame } from '@/lib/client/store';
import { describeMove } from '@/lib/describe';

export function AnalysisClient() {
  const params = useSearchParams();
  const [startFen, setStartFen] = useState(START_FEN);
  const [moves, setMoves] = useState<string[]>([]);
  const [ply, setPly] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [engineError, setEngineError] = useState(false);
  const [running, setRunning] = useState(true);
  const [lines, setLines] = useState<EngineLine[]>([]);
  const [depth, setDepth] = useState(0);
  const [preview, setPreview] = useState<{ fens: string[]; k: number; idx: number } | null>(null);
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [source, setSource] = useState<NewGame | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const router = useRouter();
  const loaded = useRef(false);

  // Position passée dans l'adresse (/analyse?fen=…), par exemple depuis la revue.
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    const f = params.get('fen');
    if (f) {
      try {
        new Chess(f);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setStartFen(f);
      } catch {
        setInputError("La position reçue dans l'adresse est invalide.");
      }
    }
  }, [params]);

  const fens = useMemo(() => {
    const c = new Chess(startFen);
    const out = [c.fen()];
    for (const s of moves) {
      if (!tryMove(c, s)) break;
      out.push(c.fen());
    }
    return out;
  }, [startFen, moves]);
  const fen = preview ? preview.fens[preview.k] : fens[ply];
  const liveFen = fens[ply];

  // Analyse en continu de la position courante.
  useEffect(() => {
    if (!running) return;
    const c = new Chess(liveFen);
    if (terminalEval(c) !== null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLines([]);
      return;
    }
    let live = true;
    setLines([]);
    setDepth(0);
    setEngineError(false);
    const eng = getAnalysisEngine();
    eng.search(liveFen, {
      depth: 30,
      multipv: 3,
      interruptible: true,
      onInfo: (ls, d) => {
        if (!live) return;
        setLines(ls);
        setDepth(d);
      },
    }).catch(() => {
      if (live) setEngineError(true);
    });
    return () => {
      live = false;
      eng.stop();
    };
  }, [liveFen, running]);

  const onMove = (m: BoardMove) => {
    const c = new Chess(liveFen);
    const r = tryMove(c, m);
    if (!r) return;
    soundForMove(r);
    setPreview(null);
    // Jouer au milieu de la ligne remplace la suite.
    setMoves((prev) => (prev[ply] === r.san ? prev : [...prev.slice(0, ply), r.san]));
    setPly(ply + 1);
  };

  const nav = useCallback((p: number) => {
    setPreview(null);
    setPly(Math.max(0, Math.min(moves.length, p)));
  }, [moves.length]);
  useKeyNav(ply, moves.length, nav);

  const load = () => {
    setInputError(null);
    setNote(null);
    if (!input.trim()) return;
    const r = parseGames(input, null);
    if (r.kind === 'error') return setInputError(r.error);
    setPreview(null);
    setInput('');
    if (r.kind === 'position') {
      setSource(null);
      setStartFen(r.fen);
      setMoves([]);
      setPly(0);
      return;
    }
    const g = r.games[0];
    setSource(g);
    setStartFen(g.start_fen);
    setMoves(g.moves.map((m) => m.san));
    setPly(g.moves.length);
    if (r.games.length > 1) setNote(`Première partie sur ${r.games.length} chargée. Le mode Précision permet de choisir.`);
  };

  // Même revue que « Mes parties », sur la ligne affichée : précision, notes, graphique.
  const review = async () => {
    setInputError(null);
    setLeaving(true);
    try {
      const same = source && source.start_fen === startFen && source.moves.length === moves.length && source.moves.every((m, i) => m.san === moves[i]);
      writeDraft(await withOpening(same ? source : gameFromMoves(startFen, moves, { white: source?.white, black: source?.black })));
      router.push('/analyse/precision');
    } catch (e) {
      setInputError((e as Error).message);
      setLeaving(false);
    }
  };

  const copy = async (what: 'fen' | 'pgn') => {
    const c = new Chess(startFen);
    moves.slice(0, ply).forEach((s) => tryMove(c, s));
    try {
      await navigator.clipboard.writeText(what === 'fen' ? c.fen() : c.pgn());
      setCopied(what);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setInputError('Le navigateur a refusé la copie.');
    }
  };

  const shownMoves = useMemo(() => moves.slice(0, ply), [moves, ply]);
  const opening = useOpening(shownMoves, startFen);

  const top = lines[0];
  const evalW = (() => {
    const c = new Chess(liveFen);
    const t = terminalEval(c);
    if (t !== null) return t;
    return top ? lineToWhite(top, liveFen) : null;
  })();
  const orientation = flipped ? 'b' : 'w';
  const arrows = !preview && top?.pv[0] ? [[top.pv[0].slice(0, 2), top.pv[0].slice(2, 4), 'g'] as [string, string, 'g']] : [];
  const lastIdx = preview ? null : ply > 0 ? ply - 1 : null;
  const lastMove = (() => {
    if (preview && preview.k > 0) {
      const c = new Chess(preview.fens[preview.k - 1]);
      const m = c.moves({ verbose: true }).find((x) => new Chess(x.after).fen() === preview.fens[preview.k]);
      return m ? ([m.from, m.to] as [string, string]) : null;
    }
    if (lastIdx == null) return null;
    const m = new Chess(fens[lastIdx]).moves({ verbose: true }).find((x) => x.san === moves[lastIdx]);
    return m ? ([m.from, m.to] as [string, string]) : null;
  })();
  const turn = new Chess(liveFen).turn();
  const mate = top?.mate != null ? top : null;

  return (
    <Stage
      evalBar={<EvalBar value={evalW} orientation={orientation} />}
      board={<Board fen={fen} orientation={orientation} movable={preview ? null : 'both'} onMove={onMove} lastMove={lastMove} arrows={arrows} label="Échiquier d'analyse" />}
      below={<div className="lg:hidden"><NavButtons ply={ply} total={moves.length} onNav={nav} /></div>}
      top={<div className="flex h-11 items-center justify-between"><span className="font-semibold">Analyse</span><span className="text-sm text-muted">{turn === 'w' ? 'Trait aux Blancs' : 'Trait aux Noirs'}</span></div>}
      panel={
        <>
          <Panel className="p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold tabular">{evalW == null ? '…' : formatEval(evalW)}</span>
                <span className="text-sm text-muted tabular">{running ? (depth ? `profondeur ${depth}` : 'calcul…') : 'en pause'}</span>
              </div>
              <Button size="sm" onClick={() => setRunning((r) => !r)} aria-pressed={!running}>{running ? <><Pause size={16} />Pause</> : <><Play size={16} />Reprendre</>}</Button>
            </div>
            {engineError && <p className="mt-2 text-sm text-danger" role="alert">Le moteur ne répond pas. Clique sur Pause puis Reprendre, ou recharge la page.</p>}
            <ol className="mt-3 grid gap-1">
              {lines.map((l, i) => {
                const sans = pvSans(liveFen, l.pv, 10);
                return (
                  <li key={i}>
                    <button type="button" onClick={() => {
                      const c = new Chess(liveFen);
                      const fs = [liveFen, ...sans.map((s) => (tryMove(c, s), c.fen()))];
                      setPreview({ fens: fs, k: 1, idx: i });
                    }} className={`flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-sheet-2 ${preview?.idx === i ? 'bg-ink-tint' : ''}`}>
                      <span className="w-14 shrink-0 rounded-[3px] bg-sheet-2 py-0.5 text-center text-sm font-bold tabular">{formatEval(lineToWhite(l, liveFen))}</span>
                      <span className="text-[15px] leading-6 tabular">{sans.map((s) => fr(s)).join(' ')}</span>
                    </button>
                  </li>
                );
              })}
              {running && !lines.length && terminalEval(new Chess(liveFen)) === null && <li className="h-20 animate-pulse rounded-md bg-sheet-2" aria-label="Calcul en cours" />}
              {terminalEval(new Chess(liveFen)) !== null && <li className="text-muted">Partie terminée dans cette position.</li>}
            </ol>
            {preview && (
              <div className="mt-2 flex items-center gap-2">
                <Button size="sm" onClick={() => setPreview({ ...preview, k: Math.max(0, preview.k - 1) })} disabled={preview.k === 0}>Précédent</Button>
                <Button size="sm" onClick={() => setPreview({ ...preview, k: Math.min(preview.fens.length - 1, preview.k + 1) })} disabled={preview.k >= preview.fens.length - 1}>Suivant</Button>
                <Button size="sm" variant="ghost" onClick={() => setPreview(null)}>Revenir à la position</Button>
              </div>
            )}
          </Panel>

          <OpeningTag opening={opening} />

          {mate && <MatePath fen={liveFen} line={mate} onStep={(k, fs) => setPreview({ fens: fs, k, idx: 0 })} />}

          <Scoresheet className="max-h-[260px] min-h-[160px]" minRows={4} sans={moves} current={ply} onSelect={nav} blackStarts={startFen.split(' ')[1] === 'b'} firstMoveNumber={+startFen.split(' ')[5] || 1} />
          <div className="hidden lg:flex"><NavButtons ply={ply} total={moves.length} onNav={nav} /></div>

          <Panel className="p-4">
            <h2 className="font-semibold">Précision de la partie</h2>
            <p className="text-sm text-muted">{moves.length ? 'Précision des deux joueurs, note de chaque coup, graphique et moments clés.' : 'Charge une partie ou joue des coups : tu auras la même revue que dans Mes parties.'}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {moves.length > 0 && <Button variant="primary" onClick={review} disabled={leaving}><Target size={18} />{leaving ? 'Ouverture…' : 'Calculer la précision'}</Button>}
              <Link href="/analyse/precision?nouvelle=1" className="inline-flex h-11 items-center rounded-md border border-rule-strong bg-sheet px-4 text-[15px] font-semibold hover:border-ink hover:text-ink">Importer une partie</Link>
            </div>
          </Panel>

          <Panel className="p-4">
            <label className="grid gap-1.5 text-sm font-semibold">
              Charger une position (FEN) ou une partie (PGN)
              <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3} className="rounded-md border border-rule-strong bg-paper p-2.5 font-mono text-[13px] font-normal outline-none focus:border-ink" />
            </label>
            {note && <p role="status" className="mt-1.5 text-sm text-muted">{note}</p>}
            {inputError && <p role="alert" className="mt-1.5 text-sm text-danger">{inputError}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="primary" onClick={load}><FolderOpen size={16} />Charger</Button>
              <Button size="sm" onClick={() => { setSource(null); setNote(null); setStartFen(START_FEN); setMoves([]); setPly(0); setPreview(null); }}><ArrowCounterClockwise size={16} />Position de départ</Button>
              <Button size="sm" onClick={() => setFlipped((f) => !f)}><ArrowsClockwise size={16} />Retourner</Button>
              {terminalEval(new Chess(liveFen)) === null && (
                <Link href={`/jouer?fen=${encodeURIComponent(liveFen)}`} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-rule-strong bg-sheet px-3 text-sm font-semibold hover:border-ink"><Robot size={16} />Jouer d&apos;ici contre un bot</Link>
              )}
              <Button size="sm" variant="ghost" onClick={() => copy('fen')}>{copied === 'fen' ? <Check size={16} /> : <Copy size={16} />}FEN</Button>
              <Button size="sm" variant="ghost" onClick={() => copy('pgn')}>{copied === 'pgn' ? <Check size={16} /> : <Copy size={16} />}PGN</Button>
            </div>
          </Panel>
        </>
      }
    />
  );
}

/** Chemin vers le mat, expliqué coup par coup. */
function MatePath({ fen, line, onStep }: { fen: string; line: EngineLine; onStep: (k: number, fens: string[]) => void }) {
  const n = Math.abs(line.mate!);
  const sans = pvSans(fen, line.pv, n * 2);
  const c = new Chess(fen);
  const steps = sans.map((s) => {
    const before = c.fen();
    const m = tryMove(c, s)!;
    return { m, before, after: c.fen() };
  });
  const fens = [fen, ...steps.map((s) => s.after)];
  const attacker = line.mate! > 0;
  const side = new Chess(fen).turn() === 'w' ? 'Blancs' : 'Noirs';
  const other = side === 'Blancs' ? 'Noirs' : 'Blancs';
  return (
    <Panel className={`p-4 ${attacker ? '' : 'border-danger'}`}>
      <div className="flex items-start gap-3">
        <span className={`rounded-md px-2 py-1 text-lg font-extrabold tabular ${attacker ? 'bg-ink-fill text-on-ink' : 'bg-danger text-white'}`}>#{n}</span>
        <div>
          <h3 className="font-semibold">{attacker ? `Mat en ${n} pour les ${side}` : `Les ${other} ont un mat en ${n}`}</h3>
          <p className="text-sm text-muted">{attacker ? 'Le chemin le plus court trouvé par Stockfish. Clique sur une étape pour la voir.' : 'Le mat ne peut plus être évité. Voici la meilleure résistance.'}</p>
        </div>
      </div>
      <ol className="mt-3 grid gap-1">
        {steps.map((s, k) => (
          <li key={k}>
            <button type="button" onClick={() => onStep(k + 1, fens)} className="flex w-full gap-2 rounded-md px-2 py-1.5 text-left hover:bg-sheet-2">
              <span className="w-12 shrink-0 font-bold tabular">{fr(s.m.san)}</span>
              <span className="text-sm text-muted">{describeMove(s.before, s.m, k % 2 === 0 ? attacker : !attacker)}</span>
            </button>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
