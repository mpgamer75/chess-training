'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChartLineUp, GraduationCap, Horse, PuzzlePiece } from '@phosphor-icons/react';
import { BOTS, findBot } from '@/lib/bots';
import { getStore, type GameSummary } from '@/lib/client/store';
import { summary } from '@/lib/stats';
import { formatDate, myAccuracy, opponent, outcome, OUTCOME_SCORE } from '@/lib/gameFacts';
import { useProgress } from '@/lib/client/progress';
import { LESSONS } from '@/content/lessons';
import { EXERCISES } from '@/content/exercises';
import { Board } from '@/components/board/Board';
import { Panel } from '@/components/ui/controls';
import { resolveFen } from '@/lib/chess';

function dayIndex(n: number) {
  const d = new Date();
  return (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % n;
}

export function HomeClient() {
  const [games, setGames] = useState<GameSummary[] | null>(null);
  const { progress } = useProgress();
  const [lastBot, setLastBot] = useState<string | null>(null);
  useEffect(() => {
    getStore().then((s) => s.list()).then(setGames).catch(() => setGames([]));
    try {
      // Préférence lue après le montage.
      // eslint-disable-next-line react-hooks/set-state-in-effect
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

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-6 lg:px-8 lg:py-8">
      <h1 className="text-[28px] font-bold">Échiquier école</h1>
      <p className="mb-6 text-muted">Joue, apprends, puis regarde ce que dit la revue.</p>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Panel className="p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Horse size={22} className="text-ink" />Jouer</h2>
          {last && (
            <Link href={`/jouer?bot=${last.id}&color=r`} className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-ink-fill px-4 py-3.5 text-on-ink hover:bg-ink-hover">
              <span><span className="block text-sm opacity-80">Revanche</span><span className="block text-lg font-semibold">{last.name} ({last.elo})</span></span>
              <ArrowRight size={22} weight="bold" />
            </Link>
          )}
          <p className="mt-4 mb-2 text-sm font-semibold text-muted">{s?.level ? 'Autour de ton niveau' : 'Pour commencer'}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {suggestions.map((b) => (
              <Link key={b.id} href={`/jouer?bot=${b.id}&color=r`} className="flex items-center gap-2.5 rounded-lg border border-rule p-2.5 hover:border-ink">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md font-bold text-white" style={{ background: `oklch(0.52 0.13 ${b.hue})` }}>{b.initials}</span>
                <span className="min-w-0"><span className="block truncate font-semibold">{b.name}</span><span className="block text-sm text-muted tabular">{b.elo}</span></span>
              </Link>
            ))}
          </div>
          <Link href="/jouer" className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink hover:underline">Tous les bots, couleur et cadence<ArrowRight size={14} /></Link>
        </Panel>

        <Panel className="p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><PuzzlePiece size={22} className="text-ink" />Exercice du jour</h2>
          <Link href="/exercices" className="mt-3 grid grid-cols-[minmax(0,180px)_1fr] items-center gap-4">
            <span className="pointer-events-none block"><Board fen={dailyFen} orientation={dailyFen.split(' ')[1] as 'w' | 'b'} coordinates={false} animate={false} label="Exercice du jour" /></span>
            <span>
              <span className="block font-semibold">{daily.theme}</span>
              <span className="block text-sm text-muted">{daily.goal}</span>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-ink">Résoudre<ArrowRight size={14} /></span>
            </span>
          </Link>
        </Panel>

        <Panel className="p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><GraduationCap size={22} className="text-ink" />Continuer le cours</h2>
          <Link href={`/cours/${continueLesson.id}`} className="mt-3 block rounded-lg border border-rule p-4 hover:border-ink">
            <span className="text-sm text-muted">{continueLesson.unit} · {continueLesson.level}</span>
            <span className="block text-lg font-semibold">{continueLesson.title}</span>
            <span className="block text-[15px] text-muted">{continueLesson.summary}</span>
          </Link>
          <p className="mt-3 text-sm text-muted">{LESSONS.filter((l) => progress.lessons[l.id]?.done).length} leçons terminées sur {LESSONS.length}.</p>
        </Panel>

        <Panel className="overflow-hidden">
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><ChartLineUp size={22} className="text-ink" />Dernières parties</h2>
            <Link href="/stats" className="text-sm font-semibold text-ink hover:underline">Progrès</Link>
          </div>
          {games === null ? <div className="mx-5 mb-5 h-24 animate-pulse rounded-md bg-sheet-2" /> : games.length === 0 ? (
            <p className="px-5 pb-5 text-muted">Aucune partie. Ta première partie contre un bot apparaîtra ici avec sa précision.</p>
          ) : (
            <ul>
              {games.slice(0, 5).map((g) => {
                const o = outcome(g);
                const a = myAccuracy(g);
                return (
                  <li key={g.id} className="border-t border-rule">
                    <Link href={`/revue/${g.id}${g.analyzed ? '' : '?analyse=1'}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-sheet-2">
                      <span className={`grid h-8 w-8 place-items-center rounded-md text-sm font-extrabold ${o === 'win' ? 'bg-ok-tint text-ok' : o === 'loss' ? 'bg-danger-tint text-danger' : 'bg-sheet-2 text-muted'}`}>{o ? OUTCOME_SCORE[o] : '?'}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate font-medium">{g.player_color ? `contre ${opponent(g)}` : `${g.white} contre ${g.black}`}</span><span className="block text-[13px] text-muted">{formatDate(g.created_at)}</span></span>
                      <span className="text-sm font-semibold tabular">{a != null ? `${a.toFixed(1).replace('.', ',')} %` : <span className="font-normal text-faint">à analyser</span>}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
