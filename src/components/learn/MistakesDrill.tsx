'use client';
// Mes erreurs : les positions de tes parties analysées où tu as fait une erreur, une gaffe ou manqué
// une occasion, à revoir selon une répétition espacée (1, 3, 7 puis 21 jours).
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Chess } from 'chess.js';
import { ArrowRight, CheckCircle, XCircle } from '@phosphor-icons/react';
import { Board, type BoardMove } from '@/components/board/Board';
import { SparkLayer } from '@/components/game/SparkLayer';
import { Button, Panel } from '@/components/ui/controls';
import { getStore, type GameRecord } from '@/lib/client/store';
import { buildQueue, extractMistakes, readDeck, recordReview, type Mistake } from '@/lib/client/mistakes';
import { GRADES } from '@/lib/review';
import { formatDate } from '@/lib/gameFacts';
import { fr, moveToUci, tryMove } from '@/lib/chess';
import { playSound, soundForMove } from '@/lib/sound';
import type { Arrow } from '@/content/types';

/** Parties analysées lues au plus, et requêtes en parallèle au plus. */
const MAX_GAMES = 30;
const CONCURRENCY = 6;

interface Session { queue: Mistake[]; due: number; fresh: number; next: string | null; total: number; analysed: number }

async function loadSession(): Promise<Session> {
  const store = await getStore();
  const list = (await store.list()).filter((g) => g.analyzed && g.player_color).slice(0, MAX_GAMES);
  const games: (GameRecord | null)[] = [];
  for (let i = 0; i < list.length; i += CONCURRENCY) {
    games.push(...(await Promise.all(list.slice(i, i + CONCURRENCY).map((g) => store.get(g.id).catch(() => null)))));
  }
  const items = games.flatMap((g) => (g ? extractMistakes(g) : []));
  const q = buildQueue(items, readDeck(), new Date());
  return { ...q, total: items.length, analysed: list.length };
}

function nextLabel(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function MistakesDrill({ modeSwitch }: { modeSwitch: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [done, setDone] = useState(0);
  useEffect(() => {
    let live = true;
    loadSession().then((s) => live && setSession(s)).catch((e: Error) => live && setError(e.message));
    return () => { live = false; };
  }, []);

  const cur = session?.queue[i];
  const aside = (body: React.ReactNode) => (
    <div className="mx-auto grid w-full max-w-[720px] gap-3 px-3 py-6 lg:py-8">
      {modeSwitch}
      <Panel className="p-4 sm:p-5">{body}</Panel>
    </div>
  );

  if (error) return aside(<p role="alert" className="text-danger">Impossible de charger tes parties : {error}. Recharge la page pour réessayer.</p>);
  if (!session) return aside(<div className="h-24 animate-pulse rounded-md bg-sheet-2" />);
  if (session.analysed === 0) {
    return aside(
      <>
        <h2 className="font-semibold">Aucune partie analysée</h2>
        <p className="mt-2 text-[15px] text-muted">Tes erreurs apparaissent ici après la revue d&apos;une partie. Chaque erreur, gaffe ou occasion manquée devient un exercice à revoir.</p>
        <Link href="/revue" className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-md bg-ink-fill px-4 font-semibold text-on-ink">Ouvrir mes parties<ArrowRight size={16} /></Link>
      </>,
    );
  }
  if (session.total === 0) {
    return aside(
      <>
        <h2 className="font-semibold">Aucune erreur trouvée</h2>
        <p className="mt-2 text-[15px] text-muted">Tes {session.analysed} partie{session.analysed > 1 ? 's' : ''} analysée{session.analysed > 1 ? 's' : ''} ne contiennent ni erreur, ni gaffe, ni occasion manquée. Analyse d&apos;autres parties pour alimenter cette série.</p>
        <Link href="/revue" className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-md px-3 font-semibold text-muted hover:bg-sheet-2">Ouvrir mes parties<ArrowRight size={16} /></Link>
      </>,
    );
  }
  if (!cur) {
    return aside(
      <>
        <h2 className="flex items-center gap-2 font-semibold"><CheckCircle size={20} weight="fill" className="text-ok" />Rien d&apos;autre à revoir aujourd&apos;hui</h2>
        <p className="mt-2 text-[15px] text-muted">{done ? `${done} position${done > 1 ? 's' : ''} revue${done > 1 ? 's' : ''} pendant cette séance. ` : ''}{session.next ? `Prochaine révision : ${nextLabel(session.next)}.` : 'Les positions revues reviendront selon tes résultats.'}</p>
      </>,
    );
  }

  const dueLeft = Math.max(0, session.due - i);
  const freshLeft = session.queue.length - i - dueLeft;
  return (
    <MistakeView
      key={cur.key}
      m={cur}
      modeSwitch={modeSwitch}
      counter={<p className="text-sm text-muted"><strong className="text-text tabular">{dueLeft}</strong> à revoir aujourd&apos;hui · {freshLeft} nouvelle{freshLeft > 1 ? 's' : ''}</p>}
      onNext={() => { setI((n) => n + 1); setDone((n) => n + 1); }}
    />
  );
}

function MistakeView({ m, modeSwitch, counter, onNext }: { m: Mistake; modeSwitch: React.ReactNode; counter: React.ReactNode; onNext: () => void }) {
  const [fen, setFen] = useState(m.fen);
  const [state, setState] = useState<'play' | 'ok' | 'ko' | 'shown'>('play');
  const [recorded, setRecorded] = useState<null | 'ok' | 'ko'>(null);
  const [last, setLast] = useState<[string, string] | null>(null);
  const turn = new Chess(m.fen).turn();
  // Seule la première tentative compte pour la répétition espacée.
  const record = (solved: boolean) => {
    if (recorded) return;
    recordReview(m.key, solved);
    setRecorded(solved ? 'ok' : 'ko');
  };
  const onMove = (bm: BoardMove) => {
    if (state === 'ok') return;
    const c = new Chess(m.fen);
    const mv = tryMove(c, bm);
    if (!mv) return;
    if (moveToUci(mv) === m.best || c.isCheckmate()) {
      soundForMove(mv);
      setFen(c.fen());
      setLast([mv.from, mv.to]);
      setState('ok');
      playSound('success');
      record(true);
    } else {
      playSound('error');
      setState('ko');
      record(false);
    }
  };
  const reveal = () => {
    record(false);
    setState('shown');
  };
  const arrows: Arrow[] = state === 'shown' ? [[m.best.slice(0, 2), m.best.slice(2, 4), 'g']] : [];
  const grade = GRADES[m.k];
  return (
    <div className="mx-auto grid w-full gap-4 lg:grid-cols-[minmax(0,auto)_clamp(340px,27vw,460px)] lg:justify-center lg:gap-5 lg:px-5 lg:py-2.5">
      <div className="mx-auto w-full lg:w-[min(calc(100dvh-20px),calc(100vw-76px-clamp(340px,27vw,460px)-60px))]">
        <SparkLayer fire={state === 'ok'}>
          <Board fen={fen} orientation={turn} movable={state === 'ok' ? null : turn} onMove={onMove} lastMove={last} arrows={arrows} label="Exercice tiré de ta partie" />
        </SparkLayer>
      </div>
      <aside className="flex flex-col gap-3 px-3 pb-8 lg:px-0">
        {modeSwitch}
        {counter}
        <Panel className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-sm text-muted">
            <span className="flex items-center gap-1.5 font-semibold"><span className="grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-extrabold text-white" style={{ background: grade.color }} aria-hidden>{grade.symbol}</span>{grade.name}</span>
            <span>contre {m.opp} · {formatDate(m.date)}</span>
          </div>
          <p className="mt-3 text-[15.5px]">Dans cette partie, tu as joué <strong>{fr(m.played)}</strong>. Trouve mieux pour les {turn === 'w' ? 'Blancs' : 'Noirs'}.</p>
          {state === 'ok' && <p role="status" className="mt-3 flex items-center gap-2 rounded-md bg-ok-tint px-3 py-2 font-medium text-ok"><CheckCircle size={18} weight="fill" />{recorded === 'ok' ? `Oui : ${fr(m.bestSan)} était le bon coup. Cette position reviendra plus tard.` : `Oui : ${fr(m.bestSan)}. Cette position reviendra demain.`}</p>}
          {state === 'ko' && <p role="alert" className="mt-3 flex items-center gap-2 rounded-md bg-danger-tint px-3 py-2 text-danger"><XCircle size={18} weight="fill" />Pas celui-là. Cherche les prises, les échecs et les menaces.</p>}
          {state === 'shown' && <p role="status" className="mt-3 rounded-md bg-sheet-2 px-3 py-2">Le bon coup était <strong>{fr(m.bestSan)}</strong> (flèche verte). Joue-le sur l&apos;échiquier. Cette position reviendra demain.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {(state === 'play' || state === 'ko') && <Button size="sm" variant="ghost" onClick={reveal}>Voir la réponse</Button>}
            <Link href={`/revue/${m.gameId}`} className="inline-flex h-9 items-center rounded-md px-3 text-sm font-semibold text-muted hover:bg-sheet-2">Ouvrir la partie</Link>
          </div>
        </Panel>
        <Button variant={state === 'ok' || state === 'shown' ? 'primary' : 'secondary'} size="lg" onClick={onNext}>
          {state === 'ok' || state === 'shown' ? 'Position suivante' : 'Passer cette position'}<ArrowRight size={18} />
        </Button>
        <p className="text-sm text-muted">Une position ratée ou dont tu as vu la réponse revient le lendemain. Trouvée du premier coup, elle revient après 3, puis 7, puis 21 jours.</p>
      </aside>
    </div>
  );
}
