'use client';
// Revue de partie façon chess.com.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Chess } from 'chess.js';
import { ArrowsClockwise, ChartLineUp, FloppyDisk, MagnifyingGlassPlus, Robot, Target, X } from '@phosphor-icons/react';
import { Board, type BoardMove } from '@/components/board/Board';
import { Stage } from '@/components/game/Stage';
import { Scoresheet } from '@/components/game/Scoresheet';
import { EvalBar } from '@/components/game/EvalBar';
import { NavButtons } from '@/components/play/PlayClient';
import { useKeyNav } from '@/components/game/useKeyNav';
import { Button, Panel, Segmented } from '@/components/ui/controls';
import { EvalGraph } from './EvalGraph';
import CountUp from '@/components/reactbits/CountUp';
import { getStore, type GameRecord } from '@/lib/client/store';
import { BAD_GRADES, GRADES, GRADE_ORDER, keyMoments, performanceFromAccuracy, type Analysis, type AnalyzeProgress, type Grade } from '@/lib/review';
import { getAnalysisEngine } from '@/lib/engine/browser';
import { explainPly, pvSans } from '@/lib/explain';
import { fr, lineToWhite, moveNumber, moveToUci, tryMove, winp } from '@/lib/chess';
import { readDraft, saveDraftAnalysis, clearDraft } from '@/lib/client/draft';
import { progressText, runReview } from '@/lib/client/runReview';
import { useOpening } from '@/lib/client/useOpening';
import { OpeningTag } from '@/components/game/OpeningTag';
import { soundForMove, playSound } from '@/lib/sound';

const DEPTHS = [
  { value: 12, label: 'Rapide' },
  { value: 14, label: 'Normale' },
  { value: 16, label: 'Précise' },
  { value: 18, label: 'Très précise' },
];

/** `id` null : partie du mode « Précision », gardée dans l'onglet et pas encore enregistrée. */
export function ReviewClient({ id, onNew }: { id: string | null; onNew?: () => void }) {
  const params = useSearchParams();
  const [game, setGame] = useState<GameRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [progress, setProgress] = useState<AnalyzeProgress | null>(null);
  const [depth, setDepth] = useState(14);
  const [ply, setPly] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [line, setLine] = useState<{ fens: string[]; sans: string[]; k: number } | null>(null);
  const [retry, setRetry] = useState<{ i: number; fen: string; msg: string | null; solved: boolean } | null>(null);
  // Recalculé depuis les coups : les parties enregistrées avant le livre portaient parfois un mauvais nom.
  const gameSans = useMemo(() => game?.moves.map((m) => m.san) ?? [], [game]);
  const opening = useOpening(gameSans, game?.start_fen);
  const openingName = opening?.name ?? game?.opening;
  const abort = useRef<AbortController | null>(null);
  const started = useRef(false);

  useEffect(() => {
    let live = true;
    (id === null ? Promise.resolve(readDraft()) : getStore().then((s) => s.get(id)))
      .then((g) => {
        if (!live) return;
        if (!g) return setError("Cette partie n'existe plus. Elle a peut-être été supprimée.");
        setGame(g);
        setAnalysis(g.analysis);
        setPly(g.moves.length);
      })
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
      abort.current?.abort();
    };
  }, [id]);

  const fens = useMemo(() => {
    if (!game) return [];
    const c = new Chess(game.start_fen);
    const out = [c.fen()];
    for (const m of game.moves) {
      if (!tryMove(c, m.san)) break;
      out.push(c.fen());
    }
    return out;
  }, [game]);
  const sans = useMemo(() => game?.moves.map((m) => m.san) ?? [], [game]);

  const run = useCallback(async () => {
    if (!game || progress) return;
    abort.current = new AbortController();
    setProgress({ phase: 'scan', done: 0, total: fens.length });
    try {
      const a = await runReview(game, depth, setProgress, abort.current.signal);
      setAnalysis(a);
      setPly(0);
      playSound('success');
      try {
        if (id === null) saveDraftAnalysis(a);
        else await (await getStore()).saveAnalysis(game.id, a);
      } catch (e) {
        setError(`Analyse faite mais non enregistrée : ${(e as Error).message}`);
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setProgress(null);
    }
  }, [game, progress, fens.length, depth, id]);

  useEffect(() => {
    if (game && !analysis && (id === null || params.get('analyse') === '1') && !started.current) {
      started.current = true;
      void run();
    }
  }, [game, analysis, params, run, id]);

  const nav = useCallback((p: number) => {
    setLine(null);
    setRetry(null);
    setPly(Math.max(0, Math.min(sans.length, p)));
  }, [sans.length]);
  useKeyNav(ply, sans.length, nav, !!game && !retry);

  if (error && !game) return <div className="mx-auto max-w-xl p-8"><p role="alert" className="text-danger">{error}</p><Link href="/revue" className="mt-4 inline-block font-semibold text-ink underline">Revenir à mes parties</Link></div>;
  if (!game) return <ReviewSkeleton />;

  const me = game.player_color ?? 'w';
  const orientation = (flipped ? (me === 'w' ? 'b' : 'w') : me) as 'w' | 'b';
  const i = ply - 1; // coup affiché
  const pr = analysis && i >= 0 ? analysis.plies[i] : null;
  const move = i >= 0 ? new Chess(fens[i]).moves({ verbose: true }).find((m) => m.san === sans[i]) : null;
  const evalNow = analysis ? analysis.evals[Math.min(ply, analysis.evals.length - 1)] : null;
  const showBest = pr && pr.best && !['best', 'brill', 'great', 'book'].includes(pr.k) && pr.best !== (move ? moveToUci(move) : '');
  const boardFen = retry ? retry.fen : line ? line.fens[line.k] : fens[ply];
  const arrows = retry || line ? [] : showBest ? [[pr!.best!.slice(0, 2), pr!.best!.slice(2, 4), 'g'] as [string, string, 'g']] : [];
  const lastMove: [string, string] | null = line && line.k > 0 ? null : move ? [move.from, move.to] : null;

  const onRetryMove = async (bm: BoardMove) => {
    if (!retry || !analysis) return;
    const c = new Chess(retry.fen);
    const m = tryMove(c, bm);
    if (!m) return;
    soundForMove(m);
    const best = analysis.plies[retry.i].best;
    if (moveToUci(m) === best) return setRetry({ ...retry, fen: c.fen(), msg: `${fr(m.san)} : c'est le meilleur coup.`, solved: true });
    // Pas le coup du moteur : on mesure ce qu'il vaut.
    const r = await getAnalysisEngine().search(c.fen(), { depth: 12 });
    const v = lineToWhite(r.lines[0], c.fen());
    const s = m.color === 'w' ? 1 : -1;
    const lost = winp(s * analysis.evals[retry.i]) - winp(s * v);
    if (lost < 3) setRetry({ ...retry, fen: c.fen(), msg: `${fr(m.san)} est aussi très bon. Stockfish préférait ${fr(analysis.plies[retry.i].bestSan ?? '')}.`, solved: true });
    else {
      playSound('error');
      setRetry({ ...retry, msg: `${fr(m.san)} n'est pas mieux. Essaie encore.`, solved: false });
    }
  };

  const keys = analysis ? keyMoments(analysis) : [];
  const perf = analysis ? { w: performanceFromAccuracy(analysis.acc.w), b: performanceFromAccuracy(analysis.acc.b) } : null;

  return (
    <Stage
      top={<SideLabel name={orientation === 'w' ? game.black : game.white} acc={analysis?.acc[orientation === 'w' ? 'b' : 'w']} />}
      bottom={<SideLabel name={orientation === 'w' ? game.white : game.black} acc={analysis?.acc[orientation]} />}
      evalBar={analysis ? <EvalBar value={evalNow} orientation={orientation} /> : undefined}
      board={
        <Board
          fen={boardFen}
          orientation={orientation}
          movable={retry && !retry.solved ? (new Chess(retry.fen).turn() as 'w' | 'b') : null}
          onMove={onRetryMove}
          lastMove={lastMove}
          arrows={arrows}
          badge={!retry && !line && pr && move ? { square: move.to, grade: pr.k } : null}
          label="Revue de la partie"
        />
      }
      below={
        <div className="flex gap-2 lg:hidden">
          <NavButtons ply={ply} total={sans.length} onNav={nav} />
          <button type="button" onClick={() => setFlipped((f) => !f)} aria-label="Retourner l'échiquier" className="grid h-11 w-12 shrink-0 place-items-center rounded-md border border-rule bg-sheet text-muted hover:border-ink hover:text-ink"><ArrowsClockwise size={18} /></button>
        </div>
      }
      panel={
        <>
          {id === null && !analysis && <DraftPanel game={game} analysis={analysis} onNew={onNew} />}
          {!analysis ? (
            <Panel className="p-4">
              <h1 className="text-lg font-bold">{game.white} contre {game.black}</h1>
              <p className="text-sm text-muted">{openingName ?? 'Ouverture non reconnue'} · {Math.ceil(sans.length / 2)} coups · {game.result}</p>
              {progress ? (
                <div className="mt-4" aria-live="polite">
                  <p className="text-[15px] font-medium">{progressText(progress)}</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-sheet-2">
                    <div className="h-full rounded-full bg-ink-fill transition-[width] duration-200" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
                  </div>
                  <Button size="sm" variant="ghost" className="mt-2" onClick={() => abort.current?.abort()}>Annuler</Button>
                </div>
              ) : (
                <div className="mt-4 grid gap-3">
                  <Segmented label="Profondeur" value={depth} onChange={setDepth} options={DEPTHS} className="w-full" />
                  <Button variant="primary" size="lg" onClick={run}><ChartLineUp size={20} weight="bold" />Lancer l&apos;analyse complète</Button>
                  <p className="text-sm text-muted">Stockfish 19 analyse chaque position dans ton navigateur, puis revérifie plus profondément les moments où la partie bascule.</p>
                </div>
              )}
              {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
            </Panel>
          ) : null}
          {!analysis && <Scoresheet className="min-h-[220px] lg:min-h-[340px] lg:flex-1" players={{ white: game.white, black: game.black, meta: [openingName, new Date(game.created_at).toLocaleDateString('fr-FR')].filter(Boolean).join(' · ') }} sans={sans} current={ply} onSelect={nav} result={game.result} blackStarts={game.start_fen.split(' ')[1] === 'b'} firstMoveNumber={+game.start_fen.split(' ')[5] || 1} />}
          {!analysis ? null : (
            <>
              <Panel className="p-4">
                <div className="grid grid-cols-2 gap-3">
                  {(['w', 'b'] as const).map((c) => (
                    <div key={c} className={`rounded-md border p-3 ${c === game.player_color ? 'border-ink bg-ink-tint' : 'border-rule'}`}>
                      <p className="truncate text-sm text-muted">{c === 'w' ? game.white : game.black}</p>
                      <p className="text-[28px] leading-tight font-bold tabular">{analysis.acc[c] != null ? <CountUp to={analysis.acc[c]!} decimals={1} duration={1.2} /> : '-'}<span className="text-base font-semibold text-muted"> %</span></p>
                      <p className="text-sm text-muted">Précision</p>
                      {perf?.[c] && <p className="mt-1 text-sm"><span className="font-semibold tabular">≈ {perf[c]}</span> <span className="text-muted">perf. estimée</span></p>}
                    </div>
                  ))}
                </div>
                <div className="mt-3"><EvalGraph startFen={game.start_fen} analysis={analysis} sans={sans} current={ply} onSelect={nav} /></div>
              </Panel>

              {id === null && <DraftPanel game={game} analysis={analysis} onNew={onNew} />}

              {i >= 0 && pr && (
                <Panel className="p-4" aria-live="polite">
                  <div className="flex items-start gap-3">
                    <span className="grid h-8 min-w-8 place-items-center rounded-full px-1.5 text-sm font-extrabold text-white" style={{ background: GRADES[pr.k].color }}>{GRADES[pr.k].symbol}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{GRADES[pr.k].name}</p>
                      <p className="text-[15px] text-muted">{explainPly(fens, sans, analysis, i)}</p>
                    </div>
                  </div>
                  {retry ? (
                    <div className="mt-3 rounded-md bg-sheet-2 p-3">
                      <p className="text-[15px] font-medium">{retry.msg ?? `Trouve mieux que ${fr(sans[retry.i])}. Joue ton coup sur l'échiquier.`}</p>
                      <div className="mt-2 flex gap-2">
                        {!retry.solved && <Button size="sm" onClick={() => setRetry({ ...retry, msg: `Le meilleur coup était ${fr(analysis.plies[retry.i].bestSan ?? '')}.`, solved: true })}>Voir la solution</Button>}
                        <Button size="sm" variant="ghost" onClick={() => setRetry(null)}><X size={16} />Fermer</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {BAD_GRADES.includes(pr.k) && <Button size="sm" onClick={() => setRetry({ i, fen: fens[i], msg: null, solved: false })}><Target size={16} />Trouver mieux</Button>}
                      {pr.pv.length > 0 && (
                        <Button size="sm" onClick={() => {
                          const ls = pvSans(fens[i], pr.pv, 8);
                          const c = new Chess(fens[i]);
                          const fs = [fens[i], ...ls.map((s) => (tryMove(c, s), c.fen()))];
                          setLine({ fens: fs, sans: ls, k: 1 });
                        }}>Voir la meilleure ligne</Button>
                      )}
                      <Link href={`/analyse?fen=${encodeURIComponent(fens[ply])}`} className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-muted hover:bg-sheet-2 hover:text-text"><MagnifyingGlassPlus size={16} />Analyser ici</Link>
                      {!new Chess(fens[ply]).isGameOver() && (
                        <Link href={`/jouer?fen=${encodeURIComponent(fens[ply])}`} className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-muted hover:bg-sheet-2 hover:text-text"><Robot size={16} />Rejouer d&apos;ici contre un bot</Link>
                      )}
                    </div>
                  )}
                  {line && (
                    <div className="mt-3 flex flex-wrap items-center gap-1">
                      {line.sans.map((s, k) => (
                        <button key={k} type="button" onClick={() => setLine({ ...line, k: k + 1 })} className={`h-8 rounded-[3px] px-2 text-sm font-medium tabular ${line.k === k + 1 ? 'bg-ink-fill text-on-ink' : 'bg-sheet-2 hover:bg-ink-tint'}`}>{fr(s)}</button>
                      ))}
                      <button type="button" onClick={() => setLine(null)} className="ml-1 grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-sheet-2" aria-label="Fermer la ligne"><X size={16} /></button>
                    </div>
                  )}
                </Panel>
              )}

          <Scoresheet className="min-h-[220px] lg:min-h-[300px]" players={{ white: game.white, black: game.black, meta: [openingName, new Date(game.created_at).toLocaleDateString('fr-FR')].filter(Boolean).join(' · ') }} sans={sans} current={ply} onSelect={nav} grades={analysis?.plies.map((p) => p.k)} result={game.result} blackStarts={game.start_fen.split(' ')[1] === 'b'} firstMoveNumber={+game.start_fen.split(' ')[5] || 1} />
              <OpeningTag opening={opening} />
              <GradeTable analysis={analysis} white={game.white} black={game.black} />

              {keys.length > 0 && (
                <Panel className="p-4">
                  <h2 className="mb-2 font-semibold">Moments clés</h2>
                  <ul className="grid gap-1">
                    {keys.map((k) => (
                      <li key={k}>
                        <button type="button" onClick={() => nav(k + 1)} className="flex h-10 w-full items-center gap-2 rounded-md px-2 text-left hover:bg-sheet-2">
                          <span className="grid h-6 min-w-6 place-items-center rounded-full px-1 text-[11px] font-extrabold text-white" style={{ background: GRADES[analysis.plies[k].k].color }}>{GRADES[analysis.plies[k].k].symbol}</span>
                          <span className="font-semibold tabular">{moveNumber(game.start_fen, k)} {fr(sans[k])}</span>
                          <span className="text-sm text-muted">{GRADES[analysis.plies[k].k].name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
            </>
          )}

          <div className="hidden items-center gap-2 lg:flex">
            <NavButtons ply={ply} total={sans.length} onNav={nav} />
            <button type="button" onClick={() => setFlipped((f) => !f)} aria-label="Retourner l'échiquier" className="grid h-11 w-12 shrink-0 place-items-center rounded-md border border-rule bg-sheet text-muted hover:border-ink hover:text-ink"><ArrowsClockwise size={18} /></button>
          </div>
        </>
      }
    />
  );
}

/** Partie non enregistrée : la garder dans Mes parties, ou passer à une autre. */
function DraftPanel({ game, analysis, onNew }: { game: GameRecord; analysis: Analysis | null; onNew?: () => void }) {
  const router = useRouter();
  const [color, setColor] = useState<'w' | 'b' | 'none'>(game.player_color ?? 'none');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const { source, white, black, level, result, termination, opening, start_fen, pgn, moves } = game;
      const id = await (await getStore()).create({ source, white, black, level, result, termination, opening, start_fen, pgn, moves, player_color: color === 'none' ? null : color, analysis });
      clearDraft();
      router.push(`/revue/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <Panel className="p-4">
      <h2 className="font-semibold">Partie non enregistrée</h2>
      <p className="text-sm text-muted">Elle reste dans cet onglet. Enregistre-la pour la retrouver dans Mes parties et dans Progrès.</p>
      {analysis && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-muted">Je jouais</span>
          <Segmented label="Je jouais" value={color} onChange={setColor} options={[{ value: 'w', label: 'Blancs' }, { value: 'b', label: 'Noirs' }, { value: 'none', label: 'Aucun' }]} />
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {analysis && <Button variant="primary" onClick={save} disabled={busy}><FloppyDisk size={18} />{busy ? 'Enregistrement…' : 'Enregistrer'}</Button>}
        <Button onClick={onNew}>Analyser une autre partie</Button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </Panel>
  );
}

function SideLabel({ name, acc }: { name: string; acc?: number | null }) {
  return (
    <div className="flex h-11 items-center justify-between gap-2">
      <span className="truncate font-semibold">{name}</span>
      {acc != null && <span className="rounded-md bg-sheet-2 px-2 py-0.5 text-sm font-semibold tabular">{acc.toFixed(1).replace('.', ',')} %</span>}
    </div>
  );
}

function GradeTable({ analysis, white, black }: { analysis: Analysis; white: string; black: string }) {
  return (
    <Panel className="overflow-hidden">
      <table className="w-full text-[15px]">
        <caption className="sr-only">Nombre de coups par note</caption>
        <thead>
          <tr className="border-b border-rule-strong bg-sheet-2 text-[12px] text-muted condensed">
            <th scope="col" className="px-3 py-1.5 text-left font-semibold">Note</th>
            <th scope="col" className="w-20 truncate px-2 py-1.5 text-right font-semibold" title={white}>Blancs</th>
            <th scope="col" className="w-20 truncate px-3 py-1.5 text-right font-semibold" title={black}>Noirs</th>
          </tr>
        </thead>
        <tbody>
          {GRADE_ORDER.map((k: Grade) => (
            <tr key={k} className="border-b border-rule last:border-0">
              <th scope="row" className="flex items-center gap-2 px-3 py-1.5 text-left font-medium">
                <span className="grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-extrabold text-white" style={{ background: GRADES[k].color }}>{GRADES[k].symbol}</span>
                {GRADES[k].name}
              </th>
              <td className="px-2 py-1.5 text-right font-semibold tabular">{analysis.counts.w[k] ?? 0}</td>
              <td className="px-3 py-1.5 text-right font-semibold tabular">{analysis.counts.b[k] ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function ReviewSkeleton() {
  return (
    <div className="mx-auto grid max-w-[1400px] gap-6 p-6 lg:grid-cols-[1fr_400px]" aria-busy="true" aria-label="Chargement de la partie">
      <div className="aspect-square w-full max-w-[760px] animate-pulse rounded-[3px] bg-sheet-2" />
      <div className="grid gap-3"><div className="h-40 animate-pulse rounded-lg bg-sheet-2" /><div className="h-72 animate-pulse rounded-lg bg-sheet-2" /></div>
    </div>
  );
}
