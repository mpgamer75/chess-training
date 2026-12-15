'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowCounterClockwise, ArrowsClockwise, CaretDoubleLeft, CaretDoubleRight, CaretLeft, CaretRight, Flag, Lightbulb, Play, ChartLineUp, Robot } from '@phosphor-icons/react';
import { BOTS, findBot, type Bot } from '@/lib/bots';
import { Board } from '@/components/board/Board';
import { Stage } from '@/components/game/Stage';
import { PlayerBar } from '@/components/game/PlayerBar';
import { Scoresheet } from '@/components/game/Scoresheet';
import { EvalBar } from '@/components/game/EvalBar';
import { Button, Segmented, Panel } from '@/components/ui/controls';
import { useSettings } from '@/lib/client/settings';
import { GRADES, BAD_GRADES } from '@/lib/review';
import { fr } from '@/lib/chess';
import { useBotGame, type GameConfig, type TimeControl } from './useBotGame';
import { useKeyNav } from '@/components/game/useKeyNav';

const TIMES: (TimeControl | null)[] = [null, { base: 180_000, inc: 2000, label: '3 | 2' }, { base: 300_000, inc: 0, label: '5 min' }, { base: 600_000, inc: 0, label: '10 min' }, { base: 900_000, inc: 10_000, label: '15 | 10' }];
const PREF = 'ee.play.v2';

function BotAvatar({ bot, size = 44 }: { bot: Bot; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-md font-bold text-white" style={{ width: size, height: size, background: 'var(--ink-tint)', color: 'var(--ink)', fontSize: size * 0.36 }} aria-hidden>
      {bot.initials}
    </span>
  );
}

function Setup({ onStart }: { onStart: (c: GameConfig) => void }) {
  const [botId, setBotId] = useState('mathis');
  const [color, setColor] = useState<'w' | 'r' | 'b'>('w');
  const [time, setTime] = useState(0);
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PREF) || '{}');
      // Préférences lues après le montage (le serveur ne connaît pas ce navigateur).
      /* eslint-disable react-hooks/set-state-in-effect */
      if (p.botId) setBotId(p.botId);
      if (p.color) setColor(p.color);
      if (typeof p.time === 'number') setTime(p.time);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      /* rien */
    }
  }, []);
  const bot = findBot(botId);
  const go = () => {
    try {
      localStorage.setItem(PREF, JSON.stringify({ botId, color, time }));
    } catch {
      /* rien */
    }
    const c = color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
    window.scrollTo({ top: 0 });
    onStart({ bot, color: c, time: TIMES[time] });
  };
  const groups: { title: string; bots: Bot[] }[] = [
    { title: 'Débutants', bots: BOTS.filter((b) => b.elo < 1000) },
    { title: 'Joueurs de club', bots: BOTS.filter((b) => b.elo >= 1000 && b.elo < 2000) },
    { title: 'Experts et maîtres', bots: BOTS.filter((b) => b.elo >= 2000) },
  ];
  return (
    <div className="mx-auto grid max-w-[1200px] gap-6 px-4 pt-6 pb-28 lg:grid-cols-[1fr_360px] lg:px-8 lg:py-8">
      <div>
        <h1 className="text-[28px] font-bold">Jouer contre un bot</h1>
        <p className="mt-1 max-w-[60ch] text-muted">Chaque bot a un Elo calibré. Au-dessus de 1320, c&apos;est Stockfish 19 qui limite lui-même sa force ; en dessous, un joueur simulé qui commet les erreurs typiques de ce niveau.</p>
        <div className="mt-6 grid gap-6">
          {groups.map((g) => (
            <section key={g.title}>
              <h2 className="mb-2 text-sm font-semibold text-muted">{g.title}</h2>
              <div role="radiogroup" aria-label={g.title} className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
                {g.bots.map((b) => (
                  <button key={b.id} type="button" role="radio" aria-checked={b.id === botId} onClick={() => setBotId(b.id)}
                    className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors ${b.id === botId ? 'border-ink bg-ink-tint' : 'border-rule bg-sheet hover:border-rule-strong'}`}>
                    <BotAvatar bot={b} size={40} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{b.name}</span>
                      <span className="block text-sm text-muted tabular">{b.elo}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t border-rule bg-sheet/95 px-4 py-3 backdrop-blur lg:hidden">
        <Button variant="primary" size="lg" onClick={go} className="w-full"><Play weight="fill" size={18} />Commencer contre {bot.name} ({bot.elo})</Button>
      </div>
      <Panel className="order-first h-fit p-5 lg:order-none lg:sticky lg:top-8">
        <div className="flex items-center gap-3">
          <BotAvatar bot={bot} size={56} />
          <div>
            <p className="text-lg font-bold">{bot.name}</p>
            <p className="text-muted tabular">Elo {bot.elo}</p>
          </div>
        </div>
        <p className="mt-3 text-[15px]">{bot.style}</p>
        <div className="mt-5 grid gap-4">
          <div className="grid gap-1.5">
            <span className="text-sm font-semibold text-muted">Tes pièces</span>
            <Segmented label="Couleur" value={color} onChange={setColor} options={[{ value: 'w', label: 'Blancs' }, { value: 'r', label: 'Au hasard' }, { value: 'b', label: 'Noirs' }]} className="w-full" />
          </div>
          <div className="grid gap-1.5">
            <span className="text-sm font-semibold text-muted">Cadence</span>
            <Segmented label="Cadence" value={time} onChange={setTime} options={TIMES.map((t, i) => ({ value: i, label: t ? t.label : 'Libre' }))} className="w-full" />
          </div>
          <Button variant="primary" size="lg" onClick={go} className="hidden w-full lg:inline-flex"><Play weight="fill" size={18} />Commencer la partie</Button>
        </div>
      </Panel>
    </div>
  );
}

export function PlayClient() {
  const params = useSearchParams();
  const [config, setConfig] = useState<GameConfig | null>(null);
  // Départ direct depuis l'accueil : /jouer?bot=mathis&color=w
  useEffect(() => {
    const id = params.get('bot');
    if (!id || config) return;
    const c = params.get('color');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConfig({ bot: findBot(id), color: c === 'b' ? 'b' : c === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : 'w', time: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);
  const { settings } = useSettings();
  const [flipped, setFlipped] = useState(false);
  const [showEval, setShowEval] = useState(false);
  const g = useBotGame(config, settings.coach);
  const orientation = (flipped ? (g.human === 'w' ? 'b' : 'w') : g.human) as 'w' | 'b';
  const nav = useCallback((p: number) => g.setView(p), [g]);
  useKeyNav(g.ply, g.sans.length, nav, !!config);

  const arrows = useMemo(() => (g.hint?.stage === 2 ? [[g.hint.from, g.hint.to, 'g'] as [string, string, 'g']] : []), [g.hint]);

  const [showBest, setShowBest] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setShowBest(false), [g.coach]);

  if (!config) return <Setup onStart={setConfig} />;
  const bot = config.bot;
  const you = { name: 'Toi', kind: 'human' as const };
  const sideBar = (side: 'w' | 'b') => {
    const isBot = side === g.botColor;
    const taken = g.material.taken[side];
    const adv = side === 'w' ? g.material.diff : -g.material.diff;
    return (
      <PlayerBar
        name={isBot ? bot.name : you.name}
        elo={isBot ? bot.elo : null}
        kind={isBot ? 'bot' : 'human'}
        hue={bot.hue}
        initials={isBot ? bot.initials : undefined}
        taken={taken}
        takenColor={side === 'w' ? 'b' : 'w'}
        advantage={adv}
        clockMs={g.clock(side)}
        clockRunning={g.clockRunning(side)}
        thinking={isBot && g.thinking}
        note={isBot ? g.botSay : null}
      />
    );
  };
  const topSide = orientation === 'w' ? 'b' : 'w';
  const coach = g.coach;
  const tools = (
    <div className="grid grid-cols-4 gap-2">
      <ToolButton label="Indice" onClick={g.askHint} disabled={!!g.result || g.turn !== g.human}><Lightbulb size={20} /></ToolButton>
      <ToolButton label="Reprendre" onClick={g.takeback} disabled={!!g.result || g.sans.length === 0}><ArrowCounterClockwise size={20} /></ToolButton>
      <ToolButton label="Retourner" onClick={() => setFlipped((f) => !f)}><ArrowsClockwise size={20} /></ToolButton>
      <ToolButton label="Abandonner" onClick={g.resign} disabled={!!g.result || g.sans.length < 1}><Flag size={20} /></ToolButton>
    </div>
  );
  const bestArrow = showBest && coach?.best ? [[coach.best.slice(0, 2), coach.best.slice(2, 4), 'g'] as [string, string, 'g'], [coach.played.slice(0, 2), coach.played.slice(2, 4), 'r'] as [string, string, 'r']] : [];
  // La pastille de la note reste sur la case d'arrivée tant que l'on regarde la position après ce coup.
  const badge = coach && g.ply === coach.ply + 1 ? { square: coach.played.slice(2, 4), grade: coach.grade } : null;
  const youWon = g.result && ((g.result.result === '1-0' && g.human === 'w') || (g.result.result === '0-1' && g.human === 'b'));

  return (
    <Stage
      top={sideBar(topSide)}
      bottom={sideBar(topSide === 'w' ? 'b' : 'w')}
      evalBar={showEval ? <EvalBar value={g.evalW} orientation={orientation} /> : undefined}
      board={
        <Board
          fen={g.fen}
          orientation={orientation}
          movable={g.result || g.viewing ? null : g.turn === g.human && !g.thinking ? g.human : null}
          premoveColor={g.result || g.viewing ? null : g.human}
          premoves={g.premoves}
          onMove={g.humanMove}
          onPremove={g.premove}
          onCancelPremoves={g.cancelPremoves}
          lastMove={g.lastMove}
          arrows={[...arrows, ...bestArrow]}
          badge={badge}
          hint={g.hint?.stage === 1 ? g.hint.from : null}
          label="Partie contre le bot"
        />
      }
      below={
        <div className="grid gap-2 lg:hidden">
          <MoveStrip sans={g.sans} ply={g.ply} onNav={nav} />
          {tools}
          <NavButtons ply={g.ply} total={g.sans.length} onNav={nav} />
        </div>
      }
      panel={
        <>
          <Panel className="hidden p-4 lg:block">
            <div className="flex gap-3">
              <BotAvatar bot={bot} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{bot.name} <span className="font-normal text-muted tabular">({bot.elo})</span></p>
                {g.botSay && <p className="relative mt-1.5 rounded-md bg-sheet-2 px-3 py-2 text-[15px]" aria-live="polite">{g.botSay}</p>}
              </div>
            </div>
          </Panel>

          {g.result ? (
            <Panel className="p-4">
              <p className="text-lg font-bold">{youWon ? 'Victoire' : g.result.result === '1/2-1/2' ? 'Partie nulle' : 'Défaite'}</p>
              <p className="text-muted">{g.result.reason}</p>
              {g.saveError && <p className="mt-2 text-sm text-danger" role="alert">Partie non enregistrée : {g.saveError}</p>}
              <div className="mt-3 grid grid-cols-2 gap-2">
                {g.savedId ? (
                  <Link href={`/revue/${g.savedId}?analyse=1`} className="col-span-2 inline-flex h-12 items-center justify-center gap-2 rounded-md bg-ink-fill px-5 font-semibold text-on-ink hover:bg-ink-hover">
                    <ChartLineUp size={20} weight="bold" />Lancer la revue de partie
                  </Link>
                ) : (
                  <span className="col-span-2 inline-flex h-12 items-center justify-center rounded-md bg-sheet-2 text-muted">Enregistrement…</span>
                )}
                <Button onClick={g.restart}><ArrowCounterClockwise size={18} />Rejouer</Button>
                <Button onClick={() => setConfig(null)}><Robot size={18} />Changer de bot</Button>
              </div>
            </Panel>
          ) : (
            coach && settings.coach && (
              <Panel className="p-4" aria-live="polite">
                <div className="flex items-start gap-3">
                  <span className="grid h-8 min-w-8 place-items-center rounded-full px-1.5 text-sm font-extrabold text-white" style={{ background: GRADES[coach.grade].color }}>{GRADES[coach.grade].symbol}</span>
                  <div className="min-w-0">
                    <p className="font-semibold"><span className="tabular">{Math.floor(coach.ply / 2) + 1}{coach.ply % 2 ? '…' : '.'} {fr(g.sans[coach.ply] ?? '')}</span> : {GRADES[coach.grade].name.toLowerCase()}</p>
                    <p className="text-[15px] text-muted">{coach.text}</p>
                    {BAD_GRADES.includes(coach.grade) && coach.best && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => setShowBest((v) => !v)}>{showBest ? 'Masquer' : 'Voir le meilleur coup'}</Button>
                        <Button size="sm" onClick={g.takeback}>Rejouer ce coup</Button>
                      </div>
                    )}
                  </div>
                </div>
              </Panel>
            )
          )}

          {g.message && <p className="rounded-md bg-carbon-p/30 px-3 py-2 text-[15px]" role="status">{g.message}</p>}

          <Scoresheet minRows={5} className="max-h-[300px] min-h-[180px] flex-1 lg:max-h-none" players={{ white: g.human === 'w' ? 'Toi' : `${bot.name} (${bot.elo})`, black: g.human === 'b' ? 'Toi' : `${bot.name} (${bot.elo})`, meta: `Partie contre un bot · ${config.time ? config.time.label : 'sans pendule'}` }} sans={g.sans} current={g.ply} onSelect={nav} grades={g.grades} result={g.result?.result} blackStarts={g.startFen.split(' ')[1] === 'b'} />

          <div className="hidden items-center justify-between lg:flex">
            <NavButtons ply={g.ply} total={g.sans.length} onNav={nav} />
          </div>
          <div className="hidden lg:block">{tools}</div>
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={showEval} onChange={(e) => setShowEval(e.target.checked)} className="h-4 w-4 accent-[var(--ink-fill)]" />
            Afficher la barre d&apos;évaluation
          </label>
        </>
      }
    />
  );
}

function ToolButton({ label, children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" {...p} className="flex h-14 flex-col items-center justify-center gap-0.5 rounded-md border border-rule bg-sheet text-[12px] font-semibold text-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-40">
      {children}
      {label}
    </button>
  );
}

export function NavButtons({ ply, total, onNav }: { ply: number; total: number; onNav: (p: number) => void }) {
  const b = 'grid h-11 flex-1 place-items-center rounded-md border border-rule bg-sheet text-muted hover:border-ink hover:text-ink disabled:opacity-40';
  return (
    <div className="flex w-full gap-2" role="group" aria-label="Parcourir les coups">
      <button type="button" className={b} onClick={() => onNav(0)} disabled={ply === 0} aria-label="Début"><CaretDoubleLeft size={18} /></button>
      <button type="button" className={b} onClick={() => onNav(ply - 1)} disabled={ply === 0} aria-label="Coup précédent"><CaretLeft size={18} /></button>
      <button type="button" className={b} onClick={() => onNav(ply + 1)} disabled={ply >= total} aria-label="Coup suivant"><CaretRight size={18} /></button>
      <button type="button" className={b} onClick={() => onNav(total)} disabled={ply >= total} aria-label="Dernier coup"><CaretDoubleRight size={18} /></button>
    </div>
  );
}

/** Feuille de partie compacte pour téléphone : les derniers coups numérotés sur une ligne. */
export function MoveStrip({ sans, ply, onNav }: { sans: string[]; ply: number; onNav: (p: number) => void }) {
  const start = Math.max(0, sans.length - 8) & ~1;
  if (!sans.length) return <p className="h-9 rounded-md border border-rule bg-sheet px-3 text-sm leading-9 text-faint">Feuille de partie : aucun coup</p>;
  return (
    <ol className="flex h-9 items-center gap-0.5 overflow-hidden rounded-md border border-rule bg-sheet px-1.5 text-sm" aria-label="Derniers coups">
      {sans.slice(start).map((s, k) => {
        const i = start + k;
        return (
          <li key={i} className="flex shrink-0 items-center">
            {i % 2 === 0 && <span className="pr-0.5 pl-1 text-faint tabular">{i / 2 + 1}.</span>}
            <button type="button" onClick={() => onNav(i + 1)} className={`rounded-[3px] px-1 py-0.5 font-medium tabular ${ply === i + 1 ? 'bg-ink-fill text-on-ink' : ''}`}>{fr(s)}</button>
          </li>
        );
      })}
    </ol>
  );
}
