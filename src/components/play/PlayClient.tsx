'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Horse, ArrowCounterClockwise, ArrowsClockwise, CaretDoubleLeft, CaretDoubleRight, CaretLeft, CaretRight, Flag, Handshake, Lightbulb, Play, ChartLineUp, Robot, Target } from '@phosphor-icons/react';
import { BOTS, CUSTOM_MIN, findBot, isCustom, type Bot } from '@/lib/bots';
import { GUIDES } from '@/content/guides';
import { OPENINGS } from '@/content/openings';
import { findStudy, type Study } from '@/lib/lineBook';
import { botTable, playerRating, type BotRow } from '@/lib/stats';
import { getStore, type GameSummary } from '@/lib/client/store';
import { useOpening } from '@/lib/client/useOpening';
import { OpeningTag } from '@/components/game/OpeningTag';
import { Board } from '@/components/board/Board';
import { Stage } from '@/components/game/Stage';
import { PlayerBar } from '@/components/game/PlayerBar';
import { Scoresheet } from '@/components/game/Scoresheet';
import { EvalBar } from '@/components/game/EvalBar';
import { Button, Segmented, Panel } from '@/components/ui/controls';
import { useSettings } from '@/lib/client/settings';
import { GRADES, BAD_GRADES } from '@/lib/review';
import { fr } from '@/lib/chess';
import { BotTile } from './BotTile';
import { SparkLayer } from '@/components/game/SparkLayer';
import { SectionBand } from '@/components/ui/SectionBand';
import { eloBand } from '@/components/ui/sections';
import { useBotGame, readOngoing, clearOngoing, type GameConfig, type OngoingGame, type TimeControl } from './useBotGame';
import { START_FEN } from '@/lib/chess';
import { Chess } from 'chess.js';
import { useKeyNav } from '@/components/game/useKeyNav';

const TIMES: (TimeControl | null)[] = [null, { base: 180_000, inc: 2000, label: '3 | 2' }, { base: 300_000, inc: 0, label: '5 min' }, { base: 600_000, inc: 0, label: '10 min' }, { base: 900_000, inc: 10_000, label: '15 | 10' }];
const PREF = 'ee.play.v2';

/** Préférences de la dernière partie (bot, couleur, cadence), partagées par l'écran de réglage et les raccourcis. */
function readPrefs(): { botId?: string; color?: 'w' | 'r' | 'b'; time?: number } {
  try {
    return JSON.parse(localStorage.getItem(PREF) || '{}');
  } catch {
    return {};
  }
}
function savePrefs(p: { botId: string; color: 'w' | 'r' | 'b'; time: number }) {
  try {
    localStorage.setItem(PREF, JSON.stringify(p));
  } catch {
    /* navigation privée */
  }
}
const roundElo = (e: number) => Math.min(3150, Math.max(CUSTOM_MIN, Math.round(e / 50) * 50));
const pickColor = (c: 'w' | 'r' | 'b' | undefined | null): 'w' | 'b' => (c === 'b' ? 'b' : c === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : 'w');
/** FEN valide pour commencer une partie, ou null. */
function validStartFen(fen: string | null): string | null {
  if (!fen) return null;
  try {
    const c = new Chess(fen);
    return c.isGameOver() ? null : c.fen();
  } catch {
    return null;
  }
}

const resumeConfig = (g: OngoingGame): GameConfig => ({ bot: findBot(g.botId), color: g.color, time: g.time, startFen: g.startFen, study: findStudy(g.study), resume: { sans: g.sans, clocks: g.clocks, grades: g.grades } });

function BotAvatar({ bot, size = 44 }: { bot: Bot; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-md font-bold text-white" style={{ width: size, height: size, background: eloBand(bot.elo).color, fontSize: size * 0.36 }} aria-hidden>
      {bot.initials}
    </span>
  );
}

/** « 3 V, 1 N, 2 D » contre un bot, ou null. */
function recordOf(rows: BotRow[], elo: number) {
  return rows.find((r) => r.elo === elo) ?? null;
}

function Setup({ onStart, startFen, initialStudy }: { onStart: (c: GameConfig) => void; startFen: string | null; initialStudy: Study | null }) {
  const [botId, setBotId] = useState('mathis');
  const [color, setColor] = useState<'w' | 'r' | 'b'>(initialStudy?.side ?? 'w');
  const [time, setTime] = useState(0);
  const [customElo, setCustomElo] = useState(1000);
  const eloTouched = useRef(false);
  const [study, setStudy] = useState<Study | null>(initialStudy);
  const [ongoing, setOngoing] = useState<OngoingGame | null>(null);
  const [games, setGames] = useState<GameSummary[]>([]);
  useEffect(() => {
    const p = readPrefs();
    // Préférences lues après le montage (le serveur ne connaît pas ce navigateur).
    /* eslint-disable react-hooks/set-state-in-effect */
    if (p.botId) {
      setBotId(p.botId);
      if (isCustom(p.botId)) setCustomElo(findBot(p.botId).elo);
    }
    if (p.color && !initialStudy) setColor(p.color);
    if (typeof p.time === 'number') setTime(p.time);
    setOngoing(readOngoing());
    /* eslint-enable react-hooks/set-state-in-effect */
    getStore().then((s) => s.list()).then((l) => {
      setGames(l);
      const r = playerRating(l);
      // Le curseur part de ton niveau, sauf si tu as déjà choisi un Elo sur mesure.
      if (r && !eloTouched.current && !(p.botId && isCustom(p.botId))) setCustomElo(roundElo(r));
    }).catch(() => { /* hors ligne : pas de résultats affichés */ });
  }, [initialStudy]);
  const rows = useMemo(() => botTable(games), [games]);
  const rating = useMemo(() => playerRating(games), [games]);
  const resume = () => {
    if (!ongoing) return;
    window.scrollTo({ top: 0 });
    onStart(resumeConfig(ongoing));
  };
  const dropOngoing = () => {
    clearOngoing();
    setOngoing(null);
  };
  const bot = findBot(botId);
  const activeStudy = startFen ? null : study;
  const go = () => {
    savePrefs({ botId, color, time });
    // Depuis une position, la couleur par défaut est le camp au trait.
    const c = activeStudy ? activeStudy.side : startFen && color === 'w' && new Chess(startFen).turn() === 'b' ? 'b' : pickColor(color);
    window.scrollTo({ top: 0 });
    onStart({ bot, color: c, time: TIMES[time], startFen: startFen ?? undefined, study: activeStudy });
  };
  const chooseCustom = (elo: number) => {
    eloTouched.current = true;
    setCustomElo(elo);
    setBotId(`custom-${elo}`);
  };
  const ongoingBot = ongoing ? findBot(ongoing.botId) : null;
  const groups: { title: string; bots: Bot[] }[] = [
    { title: 'Débutants', bots: BOTS.filter((b) => b.elo < 1000) },
    { title: 'Joueurs de club', bots: BOTS.filter((b) => b.elo >= 1000 && b.elo < 2000) },
    { title: 'Experts et maîtres', bots: BOTS.filter((b) => b.elo >= 2000) },
  ];
  const custom = isCustom(botId);
  const band = eloBand(customElo);
  const rec = recordOf(rows, bot.elo);
  return (
    <div className="mx-auto max-w-[1680px] px-4 pt-6 pb-28 lg:px-8 lg:py-7">
      <SectionBand section="jouer" icon={Horse} title="Jouer contre un bot" lead={rating ? `Ton niveau estimé contre les bots : ${rating}. Choisis un adversaire proche pour progresser.` : 'Choisis un adversaire. Après trois parties, ton niveau estimé apparaîtra ici.'} />
      {ongoing && ongoingBot && !startFen && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink/40 bg-ink-tint px-4 py-3" role="region" aria-label="Partie en cours">
          <p className="text-[15px]"><span className="font-semibold">Partie en cours contre {ongoingBot.name} ({ongoingBot.elo})</span> <span className="text-muted">· {ongoing.sans.length} demi-coups joués{ongoing.time ? ` · ${ongoing.time.label}` : ''}</span></p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={resume}><Play weight="fill" size={16} />Reprendre la partie</Button>
            <Button onClick={dropOngoing}>Oublier cette partie</Button>
          </div>
        </div>
      )}
      {startFen && (
        <div className="mb-5 flex items-center gap-4 rounded-lg border border-rule bg-sheet p-3">
          <div className="w-28 shrink-0"><Board fen={startFen} label="Position de départ" orientation={new Chess(startFen).turn()} /></div>
          <p className="text-[15px]"><span className="font-semibold">Partie depuis une position.</span> <span className="text-muted">Choisis un bot : la partie commence ici, {new Chess(startFen).turn() === 'w' ? 'les Blancs' : 'les Noirs'} au trait. Tu joues le camp au trait, sauf si tu choisis l&apos;autre couleur.</span></p>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="order-2 grid gap-6 lg:order-1">
          <section aria-labelledby="h-custom" className={`rounded-xl border bg-sheet p-4 ${custom ? 'border-transparent ring-2' : 'border-rule'}`} style={{ ['--tw-ring-color' as string]: band.color }}>
            <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
              <div className="min-w-0">
                <h2 id="h-custom" className="font-semibold">Bot sur mesure</h2>
                <p className="text-sm text-muted">{rating ? 'Réglé sur ton niveau. Monte de 100 quand tu gagnes souvent.' : 'Règle la force exacte de ton adversaire.'}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-right"><span className="block text-[26px] leading-none font-bold tabular">{customElo}</span><span className="text-[12px] font-semibold condensed" style={{ color: band.ink }}>{band.label}</span></span>
                <Button aria-pressed={custom} variant={custom ? 'primary' : 'secondary'} onClick={() => chooseCustom(customElo)}>{custom ? 'Choisi' : 'Choisir'}</Button>
              </div>
            </div>
            <input type="range" min={CUSTOM_MIN} max={3150} step={50} value={customElo} onChange={(e) => chooseCustom(+e.target.value)} aria-label="Elo du bot sur mesure" aria-valuetext={`${customElo}, ${band.label}`} className="mt-2 h-11 w-full cursor-pointer" style={{ accentColor: band.color }} />
            {rating && (
              <div className="flex flex-wrap gap-2">
                {([['Plus facile', -200], ['À ton niveau', 0], ['Plus dur', 200]] as const).map(([l, d]) => <Button key={l} size="sm" onClick={() => chooseCustom(roundElo(rating + d))}>{l}</Button>)}
              </div>
            )}
          </section>
          {groups.map((g) => (
            <section key={g.title}>
              <h2 className="mb-2 font-semibold">{g.title}</h2>
              <div role="radiogroup" aria-label={g.title} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {g.bots.map((b) => <BotTile key={b.id} bot={b} record={recordOf(rows, b.elo)} selected={b.id === botId} onSelect={() => setBotId(b.id)} />)}
              </div>
            </section>
          ))}
        </div>
        <Panel className="order-1 h-fit p-5 lg:sticky lg:top-6 lg:order-2">
          <div className="flex items-center gap-3">
            <BotAvatar bot={bot} size={56} />
            <div>
              <p className="text-lg font-bold">{bot.name}</p>
              <p className="text-muted tabular">Elo {bot.elo}{rec ? `, ${rec.win} V · ${rec.draw} N · ${rec.loss} D` : ''}</p>
            </div>
          </div>
          <p className="mt-3 text-[15px]">{bot.style}</p>
          <p className="mt-1 text-[13px] text-muted">{bot.elo >= 1320 ? 'Force réglée par Stockfish 19 lui-même.' : 'Joueur simulé, qui fait des fautes humaines.'}</p>
          <div className="mt-5 grid gap-4">
            {!startFen && (
              <label className="grid gap-1.5">
                <span className="text-sm font-semibold text-muted">Ouverture à travailler</span>
                <select value={study?.ref ?? ''} onChange={(e) => setStudy(findStudy(e.target.value))} className="h-11 w-full rounded-md border border-rule-strong bg-sheet px-3 text-[15px] font-medium">
                  <option value="">Aucune, partie libre</option>
                  <optgroup label="Systèmes">{GUIDES.map((g) => <option key={g.id} value={`guide:${g.id}`}>{g.name} ({g.side === 'w' ? 'Blancs' : 'Noirs'})</option>)}</optgroup>
                  <optgroup label="Lignes commentées">{OPENINGS.filter((o) => o.cat !== 'piege').map((o) => <option key={o.id} value={o.id}>{o.name} ({o.side === 'w' ? 'Blancs' : 'Noirs'})</option>)}</optgroup>
                </select>
              </label>
            )}
            {activeStudy ? (
              <p className="rounded-md bg-sheet-2 px-3 py-2 text-[15px]">Tu joues les {activeStudy.side === 'w' ? 'Blancs' : 'Noirs'}. Le bot répond avec les défenses du guide, puis joue à son niveau.</p>
            ) : (
              <div className="grid gap-1.5">
                <span className="text-sm font-semibold text-muted">Tes pièces</span>
                <Segmented label="Couleur" value={color} onChange={setColor} options={[{ value: 'w', label: 'Blancs' }, { value: 'r', label: 'Au hasard' }, { value: 'b', label: 'Noirs' }]} className="w-full" />
              </div>
            )}
            <div className="grid gap-1.5">
              <span className="text-sm font-semibold text-muted">Cadence</span>
              <Segmented label="Cadence" value={time} onChange={setTime} options={TIMES.map((t, i) => ({ value: i, label: t ? t.label : 'Libre' }))} className="w-full" />
            </div>
            <div className="hidden lg:block"><Button variant="primary" size="lg" onClick={go} className="w-full"><Play weight="fill" size={18} />Commencer la partie</Button></div>
          </div>
        </Panel>
      </div>
      <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t border-rule bg-sheet/95 px-4 py-3 backdrop-blur lg:hidden">
        <Button variant="primary" size="lg" onClick={go} className="w-full"><Play weight="fill" size={18} />Commencer contre {custom ? `un bot à ${bot.elo}` : `${bot.name} (${bot.elo})`}</Button>
      </div>
    </div>
  );
}

export function PlayClient() {
  const params = useSearchParams();
  const [config, setConfig] = useState<GameConfig | null>(null);
  const startFen = validStartFen(params.get('fen'));
  const studyParam = params.get('ouverture');
  const study = useMemo(() => findStudy(studyParam), [studyParam]);
  // Départ direct depuis l'accueil : /jouer?bot=mathis (couleur et cadence : celles de la dernière partie, sauf ?color=w|b|r).
  useEffect(() => {
    if (config) return;
    // Reprise directe depuis l'accueil. Sans partie gardée, on montre l'écran de réglage.
    const saved = params.get('reprendre') ? readOngoing() : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) return setConfig(resumeConfig(saved));
    const id = params.get('bot');
    if (!id) return;
    const p = readPrefs();
    const c = (params.get('color') as 'w' | 'b' | 'r' | null) ?? p.color;
    const time = typeof p.time === 'number' ? (TIMES[p.time] ?? null) : null;
     
    setConfig({ bot: findBot(id), color: study?.side ?? pickColor(c), time, startFen: startFen ?? undefined, study: startFen ? null : study });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);
  const { settings } = useSettings();
  const [flipped, setFlipped] = useState(false);
  const [showEval, setShowEval] = useState(false);
  const g = useBotGame(config, settings.coach);
  const opening = useOpening(g.sans, g.startFen);
  const [showPlan, setShowPlan] = useState(false);
  const orientation = (flipped ? (g.human === 'w' ? 'b' : 'w') : g.human) as 'w' | 'b';
  const nav = useCallback((p: number) => g.setView(p), [g]);
  useKeyNav(g.ply, g.sans.length, nav, !!config);

  const arrows = useMemo(() => (g.hint?.stage === 2 ? [[g.hint.from, g.hint.to, 'g'] as [string, string, 'g']] : []), [g.hint]);

  // Abandon en deux temps, comme sur chess.com : un premier appui demande confirmation pendant 3 secondes.
  const [confirmResign, setConfirmResign] = useState(false);
  useEffect(() => {
    if (!confirmResign) return;
    const id = setTimeout(() => setConfirmResign(false), 3000);
    return () => clearTimeout(id);
  }, [confirmResign]);
  const onResign = () => {
    if (confirmResign) {
      setConfirmResign(false);
      g.resign();
    } else setConfirmResign(true);
  };
  const downloadPgn = () => {
    const blob = new Blob([g.pgn()], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `partie-${new Date().toISOString().slice(0, 10)}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const [showBest, setShowBest] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setShowBest(false), [g.coach]);

  if (!config) return <Setup onStart={setConfig} startFen={startFen && startFen !== START_FEN ? startFen : null} initialStudy={study} />;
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
        avatarColor={isBot ? eloBand(bot.elo).color : undefined}
      />
    );
  };
  const topSide = orientation === 'w' ? 'b' : 'w';
  const coach = g.coach;
  const tools = (
    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
      <ToolButton label="Indice" onClick={g.askHint} disabled={!!g.result || g.turn !== g.human}><Lightbulb size={20} /></ToolButton>
      <ToolButton label="Reprendre" onClick={g.takeback} disabled={!!g.result || g.sans.length === 0}><ArrowCounterClockwise size={20} /></ToolButton>
      <ToolButton label="Retourner" onClick={() => setFlipped((f) => !f)}><ArrowsClockwise size={20} /></ToolButton>
      <ToolButton label={g.offering ? 'Réfléchit' : 'Nulle'} title="Proposer la nulle" aria-label="Proposer la nulle" onClick={g.offerDraw} disabled={!!g.result || g.offering || g.turn !== g.human || g.sans.length < 2}><Handshake size={20} /></ToolButton>
      <ToolButton label={confirmResign ? 'Confirmer' : 'Abandon'} onClick={onResign} disabled={!!g.result || g.sans.length < 1} aria-pressed={confirmResign} className={confirmResign ? '!border-danger !text-danger' : ''}><Flag size={20} weight={confirmResign ? 'fill' : 'regular'} /></ToolButton>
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
        <SparkLayer fire={!!youWon}>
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
        </SparkLayer>
      }
      below={
        <div className="grid gap-2 lg:hidden">
          <OpeningTag opening={opening} compact />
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

          {opening && <div className="hidden lg:block"><OpeningTag opening={opening} newTab /></div>}

          {config.study && !g.result && (
            <Panel className="p-4" role="region" aria-label="Ouverture travaillée">
              <p className="flex items-center gap-2 font-semibold"><Target size={18} style={{ color: 'var(--sec-ouv)' }} aria-hidden />{config.study.name}</p>
              {g.offPlan ? (
                <p className="mt-1 text-[15px] text-muted" aria-live="polite">Au coup {Math.floor(g.offPlan.ply / 2) + 1}, le guide jouait <strong className="text-text tabular">{fr(g.offPlan.san)}</strong>. Continue, ou reprends ton coup.</p>
              ) : g.planMoves.length ? (
                <p className="mt-1 text-[15px] text-muted" aria-live="polite">{g.turn !== g.human ? 'Tu suis le guide. Le bot répond.' : showPlan ? <>Le guide joue <strong className="text-text tabular">{g.planMoves.map((m) => fr(m)).join(' ou ')}</strong>.</> : 'À toi : joue le prochain coup du montage.'}</p>
              ) : (
                <p className="mt-1 text-[15px] text-muted" aria-live="polite">Le guide s&apos;arrête ici. Applique le plan avec les bonnes pièces.</p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {g.offPlan && <Button size="sm" onClick={g.takeback}>Reprendre mon coup</Button>}
                {!g.offPlan && g.planMoves.length > 0 && <Button size="sm" aria-pressed={showPlan} onClick={() => setShowPlan((v) => !v)}>{showPlan ? 'Cacher les coups du guide' : 'Montrer les coups du guide'}</Button>}
                <Link href={config.study.href} target="_blank" className="inline-flex h-9 items-center rounded-md px-2 text-sm font-semibold text-ink hover:underline">Ouvrir le guide</Link>
              </div>
            </Panel>
          )}

          {g.result ? (
            <Panel className="p-4">
              <p className="text-lg font-bold">{youWon ? 'Victoire' : g.result.result === '1/2-1/2' ? 'Partie nulle' : 'Défaite'}</p>
              <p className="text-muted">{g.result.reason}</p>
              {g.result.termination === 'pat' && (
                <Link href="/cours/pat" className="mt-1 inline-block font-semibold text-ink underline underline-offset-2 hover:text-ink-hover">Comprendre le pat et l&apos;éviter</Link>
              )}
              {g.saveError && <p className="mt-2 text-sm text-danger" role="alert">Partie non enregistrée : {g.saveError} Réessaie, ou télécharge le PGN pour l&apos;importer plus tard.</p>}
              <div className="mt-3 grid grid-cols-2 gap-2">
                {g.savedId ? (
                  <Link href={`/revue/${g.savedId}?analyse=1`} className="col-span-2 inline-flex h-12 items-center justify-center gap-2 rounded-md bg-ink-fill px-5 font-semibold text-on-ink hover:bg-ink-hover">
                    <ChartLineUp size={20} weight="bold" />Lancer la revue de partie
                  </Link>
                ) : g.saveError ? (
                  <>
                    <Button variant="primary" onClick={g.retrySave}>Réessayer l&apos;enregistrement</Button>
                    <Button onClick={downloadPgn}>Télécharger le PGN</Button>
                  </>
                ) : (
                  <span className="col-span-2 inline-flex h-12 items-center justify-center rounded-md bg-sheet-2 text-muted">Enregistrement…</span>
                )}
                <Button onClick={g.restart}><ArrowCounterClockwise size={18} />Rejouer</Button>
                <Button onClick={() => setConfig(null)}><Robot size={18} />Changer de bot</Button>
              </div>
            </Panel>
          ) : (
            coach && settings.coach && (
              <Panel className="p-4" aria-live="polite" role="region" aria-label="Note du coach">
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

          {g.message && (
            <div className="rounded-md bg-carbon-p/30 px-3 py-2 text-[15px]" role="status">
              <p>{g.message}</p>
              {g.engineDown && <Button size="sm" className="mt-2" onClick={g.retryBot}>Relancer le bot</Button>}
            </div>
          )}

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

function ToolButton({ label, children, className = '', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" {...p} className={`flex h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-md border border-rule bg-sheet text-[12px] font-semibold text-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-40 ${className}`}>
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
