'use client';
// Progrès : chiffres clés, précision dans le temps, grille contre les bots, notes de tes coups,
// ouvertures, et tes propres erreurs rejouées en exercices.
import CountUp from '@/components/reactbits/CountUp';
import { SectionBand } from '@/components/ui/SectionBand';
import { ChartBar as ChartBarIcon } from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Chess } from 'chess.js';
import { ArrowRight, CheckCircle, XCircle } from '@phosphor-icons/react';
import { getStore, type GameRecord, type GameSummary } from '@/lib/client/store';
import { accuracySeries, botTable, myGrades, openingTable, summary } from '@/lib/stats';
import { BAD_GRADES, GRADES, GRADE_ORDER } from '@/lib/review';
import { formatDate, OUTCOME_LABEL } from '@/lib/gameFacts';
import { useProgress } from '@/lib/client/progress';
import { LESSONS } from '@/content/lessons';
import { BOTS } from '@/lib/bots';
import { OPENINGS } from '@/content/openings';
import { Board, type BoardMove } from '@/components/board/Board';
import { Button, Panel } from '@/components/ui/controls';
import { fr, moveToUci, tryMove } from '@/lib/chess';
import { playSound, soundForMove } from '@/lib/sound';

export function ProgressClient() {
  const [games, setGames] = useState<GameSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { progress } = useProgress();
  useEffect(() => {
    getStore().then((s) => s.list()).then(setGames).catch((e) => { setError(e.message); setGames([]); });
  }, []);
  const s = useMemo(() => (games ? summary(games) : null), [games]);
  const lessonsDone = LESSONS.filter((l) => progress.lessons[l.id]?.done).length;

  if (!games || !s) return <div className="mx-auto max-w-[1100px] p-8"><div className="h-40 animate-pulse rounded-lg bg-sheet-2" /></div>;

  const series = accuracySeries(games);
  const bots = botTable(games);
  const grades = myGrades(games);
  const openings = openingTable(games).slice(0, 8);

  return (
    <div className="mx-auto max-w-[1520px] px-4 py-6 lg:px-8 lg:py-7">
      <SectionBand section="revue" icon={ChartBarIcon} title="Progrès" lead="Tout est calculé à partir de tes parties enregistrées et de leurs analyses." />
      {error && <p role="alert" className="mb-4 rounded-md bg-danger-tint px-3 py-2 text-danger">{error}</p>}

      {/* Ligne de chiffres, comme l'en-tête d'une grille de tournoi */}
      <dl className="mb-6 grid grid-cols-2 overflow-hidden rounded-lg border border-rule bg-sheet sm:grid-cols-5">
        <Fig label="Parties" value={<CountUp to={s.games} duration={0.9} />} sub={`${s.win} V · ${s.draw} N · ${s.loss} D`} />
        <Fig label="Score" value={s.scorePct != null ? <><CountUp to={s.scorePct} duration={0.9} /> %</> : '-'} sub="victoire 1, nulle ½" />
        <Fig label="Précision récente" value={s.recentAcc != null ? <><CountUp to={s.recentAcc} decimals={1} duration={1.1} /> %</> : '-'} sub="20 dernières analysées" />
        <Fig label="Niveau estimé" value={s.level ?? '-'} sub={s.level ? 'score ≥ 50 % sur 3 parties' : 'joue 3 parties contre un bot'} />
        <Fig label="Classement exercices" value={<CountUp to={progress.puzzleRating} duration={1} />} sub={`${lessonsDone} leçon${lessonsDone > 1 ? 's' : ''} terminée${lessonsDone > 1 ? 's' : ''}`} />
      </dl>

      {s.games === 0 ? (
        <EmptyGrid />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel className="p-4 lg:col-span-2">
            <h2 className="font-semibold">Précision dans le temps</h2>
            <p className="mb-3 text-sm text-muted">Ta précision à chaque partie analysée, et la moyenne glissante sur 5 parties.</p>
            {series.length >= 2 ? <AccuracyChart data={series} /> : <p className="py-6 text-center text-muted">Analyse au moins deux parties pour voir la courbe.</p>}
          </Panel>

          <Panel className="overflow-hidden lg:col-span-2">
            <div className="p-4 pb-2">
              <h2 className="font-semibold">Grille contre les bots</h2>
              <p className="text-sm text-muted">Résultats par adversaire, du plus ancien au plus récent : 1 victoire, ½ nulle, 0 défaite.</p>
            </div>
            {bots.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[15px]">
                  <thead>
                    <tr className="border-y border-rule-strong bg-sheet-2 text-[12px] text-muted condensed">
                      <th scope="col" className="px-4 py-1.5 text-left font-semibold">Bot</th>
                      <th scope="col" className="px-2 py-1.5 text-left font-semibold">Résultats</th>
                      <th scope="col" className="hidden px-2 py-1.5 text-right font-semibold sm:table-cell">Parties</th>
                      <th scope="col" className="px-2 py-1.5 text-right font-semibold">Score</th>
                      <th scope="col" className="hidden px-4 py-1.5 text-right font-semibold sm:table-cell">Précision</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bots.map((r) => (
                      <tr key={r.elo} className="border-b border-rule last:border-0">
                        <th scope="row" className="px-4 py-2 text-left font-semibold">{r.name} <span className="font-normal text-muted tabular">{r.elo}</span></th>
                        <td className="px-2 py-2">
                          <span className="flex gap-0.5">
                            {r.history.slice(-12).map((h, i, arr) => (
                              <span key={i} className={`${i < arr.length - 4 ? 'hidden sm:grid' : 'grid'} h-6 w-6 place-items-center sm:h-7 sm:w-7 rounded-[3px] border text-[13px] font-bold tabular ${h === '1' ? 'border-ink bg-ink-tint text-ink' : h === '½' ? 'border-rule-strong text-muted' : 'border-rule text-faint'}`}>{h}</span>
                            ))}
                          </span>
                        </td>
                        <td className="hidden px-2 py-2 text-right tabular sm:table-cell">{r.games}</td>
                        <td className="px-2 py-2 text-right font-semibold tabular">{r.score} %</td>
                        <td className="hidden px-4 py-2 text-right tabular sm:table-cell">{r.acc != null ? `${r.acc.toFixed(1).replace('.', ',')} %` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="px-4 pb-4 text-muted">Aucune partie contre un bot pour l&apos;instant.</p>}
          </Panel>

          <Panel className="p-4">
            <h2 className="font-semibold">Tes coups, par note</h2>
            <p className="mb-3 text-sm text-muted">{grades.games ? `Moyenne par partie, sur ${grades.games} partie${grades.games > 1 ? 's' : ''} analysée${grades.games > 1 ? 's' : ''}.` : 'Analyse une partie pour voir la répartition.'}</p>
            {grades.games > 0 && <GradeBars total={grades.total} games={grades.games} />}
          </Panel>

          <Panel className="overflow-hidden">
            <div className="p-4 pb-2">
              <h2 className="font-semibold">Ouvertures</h2>
              <p className="text-sm text-muted">Tes résultats selon l&apos;ouverture reconnue.</p>
            </div>
            {openings.length ? (
              <table className="w-full text-[15px]">
                <thead>
                  <tr className="border-y border-rule-strong bg-sheet-2 text-[12px] text-muted condensed">
                    <th scope="col" className="px-4 py-1.5 text-left font-semibold">Ouverture</th>
                    <th scope="col" className="hidden px-2 py-1.5 text-right font-semibold sm:table-cell">Parties</th>
                    <th scope="col" className="px-4 py-1.5 text-right font-semibold">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {openings.map((o) => {
                    const known = OPENINGS.find((x) => x.name === o.name);
                    return (
                      <tr key={o.name} className="border-b border-rule last:border-0">
                        <th scope="row" className="max-w-0 truncate px-4 py-2 text-left font-medium">{known ? <Link href={`/ouvertures/${known.id}`} className="hover:text-ink hover:underline">{o.name}</Link> : o.name}</th>
                        <td className="px-2 py-2 text-right tabular">{o.games}</td>
                        <td className={`px-4 py-2 text-right font-semibold tabular ${o.score < 40 ? 'text-danger' : ''}`}>{o.score} %</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : <p className="px-4 pb-4 text-muted">Aucune ouverture reconnue pour l&apos;instant.</p>}
          </Panel>

          <MistakesTrainer games={games} />
        </div>
      )}
    </div>
  );
}

/** État vide : la grille du club, prête à se remplir. */
function EmptyGrid() {
  const rows = BOTS.filter((b) => b.elo <= 1800);
  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 p-4 pb-3">
        <div>
          <h2 className="font-semibold">Grille contre les bots</h2>
          <p className="text-sm text-muted">Chaque partie s&apos;inscrit ici : 1 victoire, ½ nulle, 0 défaite. Ta précision et tes erreurs apparaissent après la revue.</p>
        </div>
        <Link href="/jouer" className="inline-flex h-11 items-center rounded-md bg-ink-fill px-5 font-semibold text-on-ink hover:bg-ink-hover">Jouer une partie</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="border-y border-rule-strong bg-sheet-2 text-[12px] text-muted condensed">
              <th scope="col" className="px-4 py-1.5 text-left font-semibold">Bot</th>
              <th scope="col" className="px-2 py-1.5 text-left font-semibold">Résultats</th>
              <th scope="col" className="px-4 py-1.5 text-right font-semibold">Score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-b border-rule last:border-0">
                <th scope="row" className="px-4 py-2 text-left font-semibold">{b.name} <span className="font-normal text-muted tabular">{b.elo}</span></th>
                <td className="px-2 py-2"><span className="flex gap-0.5">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-6 w-6 rounded-[3px] border border-dashed border-rule sm:h-7 sm:w-7 ${i > 3 ? 'hidden sm:block' : ''}`} />)}</span></td>
                <td className="px-4 py-2 text-right text-faint">-</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Fig({ label, value, sub }: { label: string; value: React.ReactNode; sub: string }) {
  return (
    <div className="border-r border-b border-rule px-4 py-3 last:border-r-0 sm:border-b-0">
      <dt className="text-[12px] font-semibold text-muted condensed">{label}</dt>
      <dd className="text-2xl font-bold tabular">{value}</dd>
      <dd className="text-[12px] text-muted">{sub}</dd>
    </div>
  );
}

function AccuracyChart({ data }: { data: ReturnType<typeof accuracySeries> }) {
  const W = 800, H = 220, P = { l: 36, r: 12, t: 10, b: 24 };
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const lo = Math.max(0, Math.floor((Math.min(...data.map((d) => d.acc)) - 5) / 10) * 10);
  const x = (i: number) => P.l + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - (v - lo) / (100 - lo)) * (H - P.t - P.b);
  const avg = data.map((_, i) => {
    const w = data.slice(Math.max(0, i - 4), i + 1);
    return w.reduce((a, b) => a + b.acc, 0) / w.length;
  });
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const ticks = [lo, lo + (100 - lo) / 2, 100].map(Math.round);
  const onMove = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - P.l) / (W - P.l - P.r)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };
  const h = hover != null ? data[hover] : null;
  return (
    <figure className="relative m-0">
      <div className="mb-2 flex gap-4 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-5 bg-ink" />Précision</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-5 border-t-2 border-dashed border-faint" />Moyenne sur 5 parties</span>
      </div>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none" role="img" aria-label={`Précision sur ${data.length} parties, dernière : ${data[data.length - 1].acc} %`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--rule)" strokeWidth={1} />
            <text x={P.l - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill="var(--muted)">{t}</text>
          </g>
        ))}
        <path d={path(avg)} fill="none" stroke="var(--faint)" strokeWidth={2} strokeDasharray="5 4" />
        <path d={path(data.map((d) => d.acc))} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round" />
        {data.map((d, i) => <circle key={d.id} cx={x(i)} cy={y(d.acc)} r={hover === i ? 6 : 4} fill="var(--ink)" stroke="var(--sheet)" strokeWidth={2} />)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="var(--rule-strong)" strokeWidth={1} />}
      </svg>
      {h && (
        <div className="pointer-events-none absolute top-6 z-10 -translate-x-1/2 rounded-md border border-rule bg-sheet px-3 py-2 text-sm shadow-lift" style={{ left: `${(x(hover!) / W) * 100}%` }}>
          <p className="font-semibold tabular">{h.acc.toFixed(1).replace('.', ',')} %</p>
          <p className="text-muted">{h.opp} · {h.outcome ? OUTCOME_LABEL[h.outcome] : 'partie importée'}</p>
          <p className="text-muted">{formatDate(h.date)}</p>
        </div>
      )}
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted hover:text-text">Voir le tableau</summary>
        <table className="mt-2 w-full">
          <thead><tr className="text-left text-muted"><th className="py-1 font-medium">Date</th><th className="font-medium">Adversaire</th><th className="text-right font-medium">Précision</th></tr></thead>
          <tbody>{[...data].reverse().map((d) => <tr key={d.id} className="border-t border-rule"><td className="py-1">{formatDate(d.date)}</td><td>{d.opp}</td><td className="text-right tabular">{d.acc.toFixed(1).replace('.', ',')} %</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

function GradeBars({ total, games }: { total: Partial<Record<string, number>>; games: number }) {
  const rows = GRADE_ORDER.map((k) => ({ k, per: (total[k] ?? 0) / games })).filter((r) => r.per > 0);
  const max = Math.max(...rows.map((r) => r.per), 1);
  return (
    <ul className="grid gap-2">
      {rows.map(({ k, per }) => (
        <li key={k} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-2 text-sm">
          <span className="flex items-center gap-1.5 font-medium"><span className="grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-extrabold text-white" style={{ background: GRADES[k].color }}>{GRADES[k].symbol}</span>{GRADES[k].name}</span>
          <span className="h-3"><span className="block h-full rounded-r-[4px]" style={{ width: `${(per / max) * 100}%`, background: GRADES[k].color }} /></span>
          <span className="text-right font-semibold tabular">{per.toFixed(1).replace('.', ',')}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Tes erreurs en exercices ---------- */
interface Mistake { gameId: string; fen: string; played: string; best: string; bestSan: string; k: string; date: string; opp: string }

function MistakesTrainer({ games }: { games: GameSummary[] }) {
  const [items, setItems] = useState<Mistake[] | null>(null);
  const [i, setI] = useState(0);
  const [state, setState] = useState<'play' | 'ok' | 'ko'>('play');
  const [fen, setFen] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const store = await getStore();
      const recent = games.filter((g) => g.analyzed && g.player_color).slice(0, 15);
      const out: Mistake[] = [];
      for (const s of recent) {
        const g: GameRecord | null = await store.get(s.id).catch(() => null);
        if (!g?.analysis) continue;
        const c = new Chess(g.start_fen);
        g.moves.forEach((m, idx) => {
          const before = c.fen();
          const mine = c.turn() === g.player_color;
          tryMove(c, m.san);
          const p = g.analysis!.plies[idx];
          if (mine && p && BAD_GRADES.includes(p.k) && p.best && p.bestSan && p.k !== 'inac') out.push({ gameId: g.id, fen: before, played: m.san, best: p.best, bestSan: p.bestSan, k: p.k, date: g.created_at, opp: g.player_color === 'w' ? g.black : g.white });
        });
      }
      if (live) setItems(out);
    })();
    return () => { live = false; };
  }, [games]);
  const cur = items?.[i];
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFen(cur?.fen ?? null);
    setState('play');
  }, [cur]);
  const onMove = (bm: BoardMove) => {
    if (!cur || !fen || state === 'ok') return;
    const c = new Chess(fen);
    const m = tryMove(c, bm);
    if (!m) return;
    if (moveToUci(m) === cur.best || c.isCheckmate()) {
      soundForMove(m);
      setFen(c.fen());
      setState('ok');
      playSound('success');
    } else {
      playSound('error');
      setState('ko');
    }
  };
  return (
    <Panel className="p-4 lg:col-span-2">
      <h2 className="font-semibold">Tes erreurs en exercices</h2>
      <p className="mb-3 text-sm text-muted">Les positions où tu as fait une erreur, une gaffe ou manqué une occasion, tirées de tes 15 dernières parties analysées. Trouve le coup que tu aurais dû jouer.</p>
      {items === null ? <div className="h-24 animate-pulse rounded-md bg-sheet-2" /> : !items.length ? <p className="text-muted">Aucune erreur trouvée dans tes parties analysées. Analyse plus de parties pour alimenter cette série.</p> : cur && fen && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,360px)_1fr]">
          <Board fen={fen} orientation={new Chess(cur.fen).turn()} movable={state !== 'ok' ? new Chess(fen).turn() : null} onMove={onMove} label="Exercice tiré de ta partie" />
          <div className="grid content-start gap-3">
            <p className="text-sm text-muted">Exercice {i + 1} sur {items.length} · contre {cur.opp} · {formatDate(cur.date)}</p>
            <p className="text-[15.5px]">Dans cette partie tu as joué <strong>{fr(cur.played)}</strong> ({GRADES[cur.k as keyof typeof GRADES].name.toLowerCase()}). Trouve mieux.</p>
            {state === 'ok' && <p role="status" className="flex items-center gap-2 rounded-md bg-ok-tint px-3 py-2 font-medium text-ok"><CheckCircle size={18} weight="fill" />Oui : {fr(cur.bestSan)} était le bon coup.</p>}
            {state === 'ko' && <p role="alert" className="flex items-center gap-2 rounded-md bg-danger-tint px-3 py-2 text-danger"><XCircle size={18} weight="fill" />Pas celui-là. Cherche les prises, les échecs et les menaces.</p>}
            <div className="flex flex-wrap gap-2">
              {state !== 'ok' && <Button size="sm" variant="ghost" onClick={() => { setState('ok'); setFen(cur.fen); }}>Voir la réponse : {fr(cur.bestSan)}</Button>}
              <Button size="sm" variant={state === 'ok' ? 'primary' : 'secondary'} onClick={() => setI((n) => (n + 1) % items.length)}>Suivant<ArrowRight size={16} /></Button>
              <Link href={`/revue/${cur.gameId}`} className="inline-flex h-9 items-center rounded-md px-3 text-sm font-semibold text-muted hover:bg-sheet-2">Ouvrir la partie</Link>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
