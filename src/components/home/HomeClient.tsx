'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpenText, ChartLineUp, GraduationCap, Horse, PuzzlePiece } from '@phosphor-icons/react';
import { BOTS, findBot } from '@/lib/bots';
import { GUIDES } from '@/content/guides';
import { MiniBoard } from '@/components/board/MiniBoard';
import { readOngoing, type OngoingGame } from '@/components/play/useBotGame';
import { chapterFen } from '@/lib/guides';
import { useGuideProgress } from '@/lib/client/guideProgress';
import { playSans } from '@/lib/chess';
import { getStore, type GameSummary } from '@/lib/client/store';
import { summary } from '@/lib/stats';
import { formatDate, myAccuracy, opponent, outcome, OUTCOME_SCORE } from '@/lib/gameFacts';
import { useProgress } from '@/lib/client/progress';
import { LESSONS } from '@/content/lessons';
import { EXERCISES } from '@/content/exercises';
import { Board } from '@/components/board/Board';
import { Panel } from '@/components/ui/controls';
import { eloBand, secVars } from '@/components/ui/sections';
import { resolveFen } from '@/lib/chess';

function dayIndex(n: number) {
  const d = new Date();
  return (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % n;
}

export function HomeClient() {
  const [games, setGames] = useState<GameSummary[] | null>(null);
  const { progress } = useProgress();
  const [lastBot, setLastBot] = useState<string | null>(null);
  const [ongoing, setOngoing] = useState<OngoingGame | null>(null);
  const { isDone } = useGuideProgress();
  useEffect(() => {
    getStore().then((s) => s.list()).then(setGames).catch(() => setGames([]));
    // Partie en cours et préférence lues après le montage.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOngoing(readOngoing());
    try {
      setLastBot(JSON.parse(localStorage.getItem('ee.play.v2') || '{}').botId ?? null);
    } catch {
      /* rien */
    }
  }, []);
  const s = useMemo(() => (games ? summary(games) : null), [games]);
  const level = s?.level ?? 800;
  const suggestions = BOTS.filter((b) => b.elo > level - 300 && b.elo <= level + 450).slice(0, 3);
  const continueLesson = LESSONS.find((l) => progress.lessons[l.id] && !progress.lessons[l.id].done) ?? LESSONS.find((l) => !progress.lessons[l.id]?.done) ?? LESSONS[0];
  const daily = EXERCISES[dayIndex(EXERCISES.length)];
  const dailyFen = resolveFen(daily.fen);
  const last = lastBot ? findBot(lastBot) : null;
  // Système commencé et pas fini, sinon le premier jamais ouvert.
  const chaptersDone = (g: (typeof GUIDES)[number]) => g.chapters.filter((c) => isDone(g.id, c.id)).length;
  const guide = GUIDES.find((g) => chaptersDone(g) > 0 && chaptersDone(g) < g.chapters.length) ?? GUIDES.find((g) => chaptersDone(g) === 0) ?? GUIDES[0];
  let ongoingFen: string | null = null;
  try {
    if (ongoing) ongoingFen = playSans(ongoing.startFen, ongoing.sans).fen();
  } catch {
    /* sauvegarde illisible : pas de carte de reprise */
  }

  return (
    <div className="mx-auto max-w-[1520px] px-4 py-6 lg:px-8 lg:py-7">
      <h1 className="text-[28px] font-bold">Échiquier école</h1>
      <p className="mb-5 text-muted">Joue, apprends, puis regarde ce que dit la revue.</p>

      {/* Bandeau de jeu : on peut lancer une partie sans rien lire d'autre */}
      <section aria-labelledby="h-play" className="section-band mb-6 p-4 sm:p-6" style={secVars('jouer')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="h-play" className="flex items-center gap-2 text-lg font-semibold"><span className="sec-chip grid h-9 w-9 place-items-center rounded-lg" style={secVars('jouer')} aria-hidden><Horse size={20} weight="fill" /></span>Jouer</h2>
          <Link href="/jouer" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink hover:underline">Tous les bots, couleur et cadence<ArrowRight size={14} /></Link>
        </div>
        {ongoing && ongoingFen && (
          <Link href="/jouer?reprendre=1" className="mt-3 flex items-center gap-4 rounded-lg border border-ink bg-sheet p-3 transition-colors hover:bg-ink-tint">
            <span className="w-24 shrink-0 sm:w-28"><MiniBoard fen={ongoingFen} orientation={ongoing.color} /></span>
            <span className="min-w-0">
              <span className="block text-lg leading-snug font-bold">Reprendre ta partie contre {findBot(ongoing.botId).name} ({findBot(ongoing.botId).elo})</span>
              <span className="block text-sm text-muted">{Math.ceil(ongoing.sans.length / 2)} coups joués{ongoing.time ? `, cadence ${ongoing.time.label}` : ''}. C&apos;est {ongoingFen.split(' ')[1] === ongoing.color ? 'à toi' : 'au bot'} de jouer.</span>
            </span>
            <ArrowRight size={22} weight="bold" className="ml-auto shrink-0 text-ink" aria-hidden />
          </Link>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {s?.level && (
            <Link href={`/jouer?bot=custom-${Math.max(250, Math.min(3150, Math.round(s.level / 50) * 50))}`} className="inline-flex h-12 items-center gap-2 rounded-md bg-ink-fill px-5 font-semibold text-on-ink hover:bg-ink-hover">
              Partie à ton niveau ({Math.max(250, Math.min(3150, Math.round(s.level / 50) * 50))})<ArrowRight size={18} weight="bold" />
            </Link>
          )}
          {last && (
            <Link href={`/jouer?bot=${last.id}`} className={`inline-flex h-12 items-center gap-2 rounded-md px-5 font-semibold ${s?.level ? 'border border-rule-strong bg-sheet hover:border-ink' : 'bg-ink-fill text-on-ink hover:bg-ink-hover'}`}>
              Revanche contre {last.name} ({last.elo})<ArrowRight size={18} weight="bold" />
            </Link>
          )}
          {suggestions.filter((b) => b.id !== last?.id).map((b) => (
            <Link key={b.id} href={`/jouer?bot=${b.id}`} className="inline-flex h-12 items-center gap-2.5 rounded-md border border-rule-strong bg-sheet pr-4 pl-1.5 font-semibold hover:border-ink">
              <span className="grid h-9 w-9 place-items-center rounded-[5px] text-sm font-extrabold text-white" style={{ background: eloBand(b.elo).color }} aria-hidden>{b.initials}</span>
              {b.name}<span className="font-normal text-muted tabular">{b.elo}</span>
            </Link>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{s?.level ? `Ton niveau estimé contre les bots : ${s.level}, sur tes 30 dernières parties.` : 'Commence par un bot à 600 ou 800 : le niveau estimé apparaîtra après quelques parties.'}</p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <Panel className="p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><span className="sec-chip grid h-9 w-9 place-items-center rounded-lg" style={secVars('exo')} aria-hidden><PuzzlePiece size={20} weight="fill" /></span>Exercice du jour</h2>
          <Link href={`/exercices?id=${encodeURIComponent(daily.id)}`} className="mt-3 grid grid-cols-[minmax(0,180px)_1fr] items-center gap-4">
            <span className="pointer-events-none block"><Board fen={dailyFen} orientation={dailyFen.split(' ')[1] as 'w' | 'b'} coordinates={false} animate={false} label="Exercice du jour" /></span>
            <span>
              <span className="block font-semibold">{daily.theme}</span>
              <span className="block text-sm text-muted">{daily.goal}</span>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold" style={{ color: 'var(--sec-exo)' }}>Résoudre<ArrowRight size={14} /></span>
            </span>
          </Link>
        </Panel>

        <Panel className="p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><span className="sec-chip grid h-9 w-9 place-items-center rounded-lg" style={secVars('cours')} aria-hidden><GraduationCap size={20} weight="fill" /></span>Continuer le cours</h2>
          <Link href={`/cours/${continueLesson.id}`} className="group mt-3 block">
            <span className="block text-lg font-semibold group-hover:text-ink">{continueLesson.title}</span>
            <span className="block text-sm text-muted">{continueLesson.unit} · {continueLesson.level} · {continueLesson.minutes} min</span>
            <span className="mt-1 block text-[15px] text-muted">{continueLesson.summary}</span>
            <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold" style={{ color: 'var(--sec-cours)' }}>Ouvrir la leçon<ArrowRight size={14} /></span>
          </Link>
          <p className="mt-3 border-t border-rule pt-3 text-sm text-muted">{LESSONS.filter((l) => progress.lessons[l.id]?.done).length} leçons terminées sur {LESSONS.length}.</p>
        </Panel>

        <Panel className="p-5 lg:col-span-2 xl:col-span-1">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><span className="sec-chip grid h-9 w-9 place-items-center rounded-lg" style={secVars('ouv')} aria-hidden><BookOpenText size={20} weight="fill" /></span>Un système à apprendre</h2>
          <Link href={`/ouvertures/systemes/${guide.id}`} className="mt-3 grid grid-cols-[minmax(0,180px)_1fr] items-center gap-4">
            <MiniBoard fen={chapterFen(guide.chapters[0])} orientation={guide.side} />
            <span className="min-w-0">
              <span className="block font-semibold">{guide.name}</span>
              <span className="block text-sm text-muted">{guide.tagline}</span>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold" style={{ color: 'var(--sec-ouv)' }}>{chaptersDone(guide) ? `Continuer (${chaptersDone(guide)} sur ${guide.chapters.length})` : 'Apprendre'}<ArrowRight size={14} /></span>
            </span>
          </Link>
        </Panel>

        <section aria-labelledby="h-games" className="overflow-hidden rounded-lg border border-rule bg-sheet lg:col-span-2 xl:col-span-3">
          <div className="flex items-center justify-between px-5 pt-4 pb-3">
            <h2 id="h-games" className="flex items-center gap-2 text-lg font-semibold"><span className="sec-chip grid h-9 w-9 place-items-center rounded-lg" style={secVars('revue')} aria-hidden><ChartLineUp size={20} weight="fill" /></span>Dernières parties</h2>
            <Link href="/stats" className="inline-flex min-h-11 items-center text-sm font-semibold text-ink hover:underline">Voir les progrès</Link>
          </div>
          {games === null ? <div className="mx-5 mb-5 h-24 animate-pulse rounded-md bg-sheet-2" /> : games.length === 0 ? (
            <p className="px-5 pb-5 text-muted">Aucune partie. Ta première partie contre un bot apparaîtra ici avec sa précision.</p>
          ) : (
            <table className="w-full text-[15px]">
              <thead>
                <tr className="border-y border-rule-strong bg-sheet-2 text-[12px] text-muted condensed">
                  <th scope="col" className="w-12 px-3 py-1.5 text-center font-semibold">Pts</th>
                  <th scope="col" className="px-3 py-1.5 text-left font-semibold">Adversaire</th>
                  <th scope="col" className="hidden px-3 py-1.5 text-left font-semibold sm:table-cell">Date</th>
                  <th scope="col" className="px-5 py-1.5 text-right font-semibold">Précision</th>
                </tr>
              </thead>
              <tbody>
                {games.slice(0, 5).map((g) => {
                  const o = outcome(g);
                  const a = myAccuracy(g);
                  const href = `/revue/${g.id}${g.analyzed ? '' : '?analyse=1'}`;
                  return (
                    <tr key={g.id} className="border-b border-rule last:border-0 hover:bg-sheet-2">
                      <td className="px-3 py-2 text-center"><span className={`inline-grid h-7 w-7 place-items-center rounded-[3px] border text-sm font-extrabold ${o === 'win' ? 'border-ink text-ink' : 'border-rule text-muted'}`}>{o ? OUTCOME_SCORE[o] : '?'}</span></td>
                      <td className="max-w-0 truncate px-3 py-2"><Link href={href} className="font-medium hover:text-ink hover:underline">{g.player_color ? opponent(g) : `${g.white} contre ${g.black}`}</Link></td>
                      <td className="hidden px-3 py-2 text-muted sm:table-cell">{formatDate(g.created_at)}</td>
                      <td className="px-5 py-2 text-right font-semibold tabular">{a != null ? `${a.toFixed(1).replace('.', ',')} %` : <Link href={href} className="font-normal text-ink hover:underline">analyser</Link>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
