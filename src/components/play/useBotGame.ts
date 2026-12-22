'use client';
/* eslint-disable react-hooks/immutability -- les refs (grades, humanMoveRef) ne sont modifiées que dans des rappels et des effets, jamais pendant le rendu ; l'analyse du compilateur React les confond avec des valeurs figées. */
// Contrôleur d'une partie contre un bot. L'état mutable vit dans des refs ; `bump` redessine.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move } from 'chess.js';
import { getAnalysisEngine, getEngine } from '@/lib/engine/browser';
import { acceptsDraw, pickBotMove, thinkTime, type Bot } from '@/lib/bots';
import { loadBook, openingNameOf, type OpeningBook } from '@/lib/openingBook';
import { LineBook, repertoireLines, type Study } from '@/lib/lineBook';
import { fr, lineToWhite, material, moveToUci, START_FEN, tryMove, uciToMove, uciToSan, winp, MATE_SCORE, terminalEval } from '@/lib/chess';
import type { Grade } from '@/lib/review';
import { OPENINGS } from '@/content/openings';
import { piecesFromFen, fenBoard } from '@/components/board/geometry';
import type { BoardMove } from '@/components/board/Board';
import { playSound, soundForMove } from '@/lib/sound';
import { getStore } from '@/lib/client/store';

export interface TimeControl { base: number; inc: number; label: string }
export interface GameConfig {
  bot: Bot;
  color: 'w' | 'b';
  time: TimeControl | null;
  startFen?: string;
  /** Ouverture à travailler : le bot y répond avec les lignes du guide. */
  study?: Study | null;
  /** Reprise d'une partie interrompue (rechargement, changement d'application). */
  resume?: { sans: string[]; clocks: { w: number; b: number } | null; grades: (Grade | null)[] };
}

/** Partie en cours, gardée dans ce navigateur après chaque coup pour survivre à un rechargement. */
export interface OngoingGame {
  botId: string;
  color: 'w' | 'b';
  time: TimeControl | null;
  startFen: string;
  /** Référence de l'ouverture travaillée (voir findStudy). */
  study?: string;
  sans: string[];
  clocks: { w: number; b: number } | null;
  grades: (Grade | null)[];
  at: string;
}
export const ONGOING_KEY = 'ee.ongoing.v1';
/** Une partie interrompue depuis plus de 7 jours n'est plus proposée. */
export function readOngoing(): OngoingGame | null {
  try {
    const g = JSON.parse(localStorage.getItem(ONGOING_KEY) || 'null') as OngoingGame | null;
    if (!g || !Array.isArray(g.sans) || !g.sans.length) return null;
    if (Date.now() - Date.parse(g.at) > 7 * 86_400_000) return null;
    return g;
  } catch {
    return null;
  }
}
export function clearOngoing() {
  try {
    localStorage.removeItem(ONGOING_KEY);
  } catch {
    /* navigation privée */
  }
}
export interface GameResult { result: '1-0' | '0-1' | '1/2-1/2'; reason: string; termination: string }
export interface CoachNote { ply: number; grade: Grade; text: string; best: string | null; bestSan: string | null; loss: number; played: string }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function gradeLive(o: { loss: number; dcp: number; isBest: boolean; mateMissed: boolean; mates: boolean; book: boolean }): Grade {
  // Seuils un peu plus tolérants que la revue complète, avec un garde-fou en centipions (profondeur courte).
  if (o.mates) return 'best';
  if (o.mateMissed) return 'miss';
  if (o.isBest) return 'best';
  if (o.book) return 'book';
  if (o.loss < 3) return 'exc';
  if (o.loss < 7) return 'good';
  if (o.loss < 14 || o.dcp < 90) return 'inac';
  if (o.loss < 25 || o.dcp < 220) return 'mist';
  return 'blun';
}

const SAY = {
  hello: ['Bonne partie !', 'Tout est en place. À toi de jouer.', 'Allons-y.'],
  capture: ['Merci pour la pièce.', 'Je prends.', 'Celle-là était en prise.'],
  drawNo: ['Pas encore. Il reste du jeu.', 'Non merci, je continue.'],
  drawEarly: ['Il est trop tôt pour une nulle. Jouons encore un peu.'],
  check: ['Échec !', 'Attention à ton roi.'],
  oops: ['Aïe, je ne l\'avais pas vu.', 'Bien vu.', 'Joli coup.'],
  win: ['Bien joué de ma part, je crois. Regarde la revue pour comprendre.', 'Partie terminée. On rejoue ?'],
  lose: ['Bravo, tu m\'as battu !', 'Bien joué. Tu progresses.'],
  draw: ['Partage des points.', 'Nulle. Une partie serrée.'],
};
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];

export function useBotGame(config: GameConfig | null, coachOn: boolean) {
  const chess = useRef(new Chess());
  const startFen = useRef(START_FEN);
  // Ce que le rendu lit : une copie figée de la partie, publiée à chaque changement.
  const snapOf = () => ({ fen: chess.current.fen(), history: chess.current.history({ verbose: true }), startFen: startFen.current, grades: [...grades.current] });
  const [snap, setSnap] = useState(() => ({ fen: START_FEN, history: [] as Move[], startFen: START_FEN, grades: [] as (Grade | null)[] }));
  const bump = useCallback(() => setSnap(snapOf()), []);
  const token = useRef(0);
  const [view, setView] = useState<number | null>(null);
  const [premoves, setPremoves] = useState<BoardMove[]>([]);
  const premovesRef = useRef<BoardMove[]>([]);
  const [thinking, setThinking] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const resultRef = useRef<GameResult | null>(null);
  const [coach, setCoach] = useState<CoachNote | null>(null);
  const grades = useRef<(Grade | null)[]>([]);
  const [evalW, setEvalW] = useState<number | null>(null);
  const [hint, setHint] = useState<{ stage: 1 | 2; from: string; to: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [botSay, setBotSay] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [engineDown, setEngineDown] = useState(false);
  const clocks = useRef<{ w: number; b: number; running: 'w' | 'b' | null; since: number }>({ w: 0, b: 0, running: null, since: 0 });
  const [clockView, setClockView] = useState<{ w: number; b: number; running: 'w' | 'b' | null }>({ w: 0, b: 0, running: null });
  const names = useRef<OpeningBook | null>(null);
  const announced = useRef(false);
  const lastOffer = useRef(-99);
  const [offering, setOffering] = useState(false);
  const [offPlan, setOffPlan] = useState<{ ply: number; san: string } | null>(null);
  const studyRef = config?.study?.ref;
  const studyBook = useMemo(() => (studyRef ? new LineBook(repertoireLines([studyRef])) : null), [studyRef]);
  useEffect(() => {
    loadBook().then((b) => { names.current = b; }).catch(() => { /* pas de nom d'ouverture */ });
  }, []);
  const cfg = useRef(config);
  useLayoutEffect(() => {
    cfg.current = config;
  }, [config]);

  const human = config?.color ?? 'w';
  const botColor = human === 'w' ? 'b' : 'w';

  const setPre = (p: BoardMove[]) => {
    premovesRef.current = p;
    setPremoves(p);
  };

  /* ---------- Pendules ---------- */
  const clockNow = useCallback((side: 'w' | 'b') => {
    const c = clocks.current;
    return c.running === side ? c[side] - (performance.now() - c.since) : c[side];
  }, []);
  const pressClock = useCallback((mover: 'w' | 'b') => {
    const tc = cfg.current?.time;
    if (!tc) return;
    const c = clocks.current;
    if (c.running === mover) c[mover] = c[mover] - (performance.now() - c.since) + tc.inc;
    c.running = mover === 'w' ? 'b' : 'w';
    c.since = performance.now();
  }, []);

  /* ---------- Partie en cours, gardée après chaque coup ---------- */
  const persist = useCallback(() => {
    const conf = cfg.current;
    if (!conf || resultRef.current) return;
    const sans = chess.current.history();
    if (!sans.length) return clearOngoing();
    const tc = conf.time;
    const g: OngoingGame = {
      botId: conf.bot.id,
      color: conf.color,
      time: tc,
      startFen: startFen.current,
      study: conf.study?.ref,
      sans,
      clocks: tc ? { w: Math.max(0, clockNow('w')), b: Math.max(0, clockNow('b')) } : null,
      grades: grades.current.slice(0, sans.length),
      at: new Date().toISOString(),
    };
    try {
      localStorage.setItem(ONGOING_KEY, JSON.stringify(g));
    } catch {
      /* navigation privée : pas de reprise possible */
    }
  }, [clockNow]);

  /* ---------- Fin de partie et sauvegarde ---------- */
  const save = useCallback(async (res: GameResult) => {
    const conf = cfg.current;
    if (!conf) return;
    const c = chess.current;
    const moves = c.history({ verbose: true });
    if (!moves.length) return;
    const sans = moves.map((m) => m.san);
    const you = 'Toi';
    const botName = `${conf.bot.name} (${conf.bot.elo})`;
    c.setHeader('Event', 'Partie contre un bot');
    c.setHeader('White', conf.color === 'w' ? you : botName);
    c.setHeader('Black', conf.color === 'b' ? you : botName);
    c.setHeader('Result', res.result);
    c.setHeader('Date', new Date().toISOString().slice(0, 10).replace(/-/g, '.'));
    try {
      const store = await getStore();
      const id = await store.create({
        source: 'jouer',
        white: conf.color === 'w' ? you : botName,
        black: conf.color === 'b' ? you : botName,
        player_color: conf.color,
        level: `Bot ${conf.bot.elo}`,
        result: res.result,
        termination: res.termination,
        opening: await openingNameOf(sans, startFen.current),
        start_fen: startFen.current,
        pgn: c.pgn().slice(0, 20000),
        moves: moves.map((m) => ({ san: m.san, uci: moveToUci(m) })),
      });
      setSavedId(id);
      setSaveError(null);
    } catch (e) {
      setSaveError((e as Error).message || 'Erreur inconnue.');
    }
  }, []);

  /** Nouvel essai d'enregistrement après un échec (réseau, code d'accès). */
  const retrySave = useCallback(() => {
    const res = resultRef.current;
    if (!res) return;
    setSaveError(null);
    void save(res);
  }, [save]);

  /** PGN de la partie, pour la garder même si l'enregistrement échoue. */
  const pgn = useCallback(() => chess.current.pgn(), []);

  const finish = useCallback(
    (res: GameResult) => {
      if (resultRef.current) return;
      resultRef.current = res;
      clearOngoing();
      clocks.current.running = null;
      setResult(res);
      setPre([]);
      setThinking(false);
      setHint(null);
      playSound('end');
      const you = cfg.current?.color;
      const youWon = (res.result === '1-0' && you === 'w') || (res.result === '0-1' && you === 'b');
      setBotSay(res.result === '1/2-1/2' ? pick(SAY.draw) : youWon ? pick(SAY.lose) : pick(SAY.win));
      void save(res);
    },
    [save],
  );

  const checkEnd = useCallback(() => {
    const c = chess.current;
    if (c.isCheckmate()) {
      const winner = c.turn() === 'w' ? 'b' : 'w';
      finish({ result: winner === 'w' ? '1-0' : '0-1', reason: `Échec et mat. ${winner === human ? 'Tu gagnes.' : 'Tu perds.'}`, termination: 'mat' });
      return true;
    }
    if (c.isStalemate()) return finish({ result: '1/2-1/2', reason: 'Pat : le roi n\'est pas en échec mais aucun coup n\'est possible.', termination: 'pat' }), true;
    if (c.isInsufficientMaterial()) return finish({ result: '1/2-1/2', reason: 'Nulle : matériel insuffisant pour mater.', termination: 'matériel insuffisant' }), true;
    if (c.isThreefoldRepetition()) return finish({ result: '1/2-1/2', reason: 'Nulle par triple répétition.', termination: 'répétition' }), true;
    if (c.isDrawByFiftyMoves()) return finish({ result: '1/2-1/2', reason: 'Nulle : 50 coups sans prise ni coup de pion.', termination: '50 coups' }), true;
    return false;
  }, [finish, human]);

  /* ---------- Coach ---------- */
  const runCoach = useCallback(async (before: string, m: Move, ply: number, tk: number) => {
    const eng = getAnalysisEngine();
    const r0 = await eng.search(before, { depth: 12, multipv: 1 });
    const c = chess.current;
    const afterC = new Chess(before);
    tryMove(afterC, m.san);
    const after = afterC.fen();
    const term = terminalEval(afterC);
    const r1 = term === null ? await eng.search(after, { depth: 12, multipv: 1 }) : null;
    if (tk !== token.current || !r0.lines[0]) return;
    const s = m.color === 'w' ? 1 : -1;
    const wb = lineToWhite(r0.lines[0], before);
    const wa = term ?? lineToWhite(r1?.lines[0], after);
    if (!c.isGameOver() || term !== null) setEvalW(wa);
    const cb = Math.max(-MATE_SCORE, Math.min(MATE_SCORE, s * wb));
    const ca = Math.max(-MATE_SCORE, Math.min(MATE_SCORE, s * wa));
    const loss = Math.max(0, winp(cb) - winp(ca));
    const dcp = Math.max(0, Math.min(cb, 3000) - Math.min(ca, 3000));
    const best = r0.lines[0].pv[0] ?? null;
    const played = moveToUci(m);
    const sans = c.history().slice(0, ply + 1);
    const book = startFen.current === START_FEN && ply < 24 && (OPENINGS.some((o) => o.cat !== 'piege' && sans.every((x, i) => o.moves.split(' ')[i] === x)) || (loss < 5 && !!names.current?.has(after)));
    const mateMissed = r0.lines[0].mate != null && r0.lines[0].mate > 0 && !(ca >= MATE_SCORE - 1000) && !afterC.isCheckmate();
    const grade = gradeLive({ loss, dcp, isBest: played === best, mateMissed, mates: afterC.isCheckmate(), book });
    const bestSan = best ? uciToSan(before, best) : null;
    let text: string;
    if (grade === 'best') text = afterC.isCheckmate() ? 'Échec et mat.' : "C'est exactement le coup de Stockfish.";
    else if (grade === 'book') text = 'Coup de théorie, joué par les maîtres.';
    else if (grade === 'miss') text = `Tu avais un mat en ${r0.lines[0].mate}. Il commençait par ${bestSan ? fr(bestSan) : '?'}.`;
    else if (grade === 'exc' || grade === 'good') text = `Bien joué. Stockfish préférait ${bestSan ? fr(bestSan) : '?'}.`;
    else text = `Le meilleur coup était ${bestSan ? fr(bestSan) : '?'}. Tu perds environ ${Math.round(loss)} % de chances de gain.`;
    grades.current[ply] = grade;
    setSnap((sn) => ({ ...sn, grades: [...grades.current] }));
    setCoach({ ply, grade, text, best, bestSan, loss, played });
  }, []);

  /* ---------- Coups ---------- */
  const applyMove = useCallback(
    (mv: string | { from: string; to: string; promotion?: string }) => {
      const before = chess.current.fen();
      const m = tryMove(chess.current, mv);
      if (!m) return null;
      pressClock(m.color);
      soundForMove(m);
      setView(null);
      setHint(null);
      bump();
      persist();
      return { m, before };
    },
    [bump, pressClock, persist],
  );

  const botTurn = useCallback(async () => {
    const conf = cfg.current;
    if (!conf || resultRef.current) return;
    const c = chess.current;
    if (c.turn() === conf.color) return;
    const tk = token.current;
    setThinking(true);
    const t0 = performance.now();
    const fen = c.fen();
    const sans = c.history();
    const legal = c.moves().length;
    let uci: string | null = null;
    // Si le moteur plante (Worker tué par le système), getEngine() en recrée un : on réessaie une fois.
    for (let attempt = 0; attempt < 2 && !uci; attempt++) {
      try {
        uci = await pickBotMove(getEngine(), fen, sans, conf.bot, Math.random, {
          history: { fen: startFen.current, moves: c.history({ verbose: true }).map(moveToUci) },
          study: conf.study?.ref,
          clockMs: conf.time ? clockNow(c.turn()) : null,
        });
      } catch {
        uci = null;
      }
      if (tk !== token.current) return;
    }
    const wait = thinkTime(conf.bot.elo, legal, Math.random(), conf.time ? clockNow(c.turn()) : null) - (performance.now() - t0);
    if (wait > 0) await sleep(wait);
    if (tk !== token.current || resultRef.current) return;
    setThinking(false);
    if (!uci) {
      setEngineDown(true);
      setMessage('Le moteur ne répond pas. Clique sur « Relancer le bot » ou recharge la page : ta partie est gardée.');
      return;
    }
    setEngineDown(false);
    const res = applyMove(uciToMove(uci));
    if (!res) return;
    if (res.m.captured && Math.random() < 0.35) setBotSay(pick(SAY.capture));
    else if (res.m.san.includes('+') && Math.random() < 0.4) setBotSay(pick(SAY.check));
    else if (!announced.current && chess.current.history().length >= 5) {
      // Une seule fois par partie, le bot nomme l'ouverture quand elle devient précise.
      const hit = names.current?.find(chess.current.history(), startFen.current);
      if (hit && hit.ply >= 4) {
        announced.current = true;
        setBotSay(`${hit.family} : on est dans ${hit.variation ? 'une ligne connue' : 'la théorie'}.`);
      }
    }
    if (checkEnd()) return;
    // Prémouvements : on joue le premier s'il est devenu légal, sinon on les annule tous.
    const queue = premovesRef.current;
    if (queue.length) {
      const [first, ...rest] = queue;
      const legalNow = new Chess(chess.current.fen()).moves({ verbose: true }).some((x) => x.from === first.from && x.to === first.to);
      if (legalNow) {
        setPre(rest);
        // Laisse le temps de voir le coup du bot avant le prémouvement.
        await sleep(90);
        if (tk === token.current) humanMoveRef.current?.(first, true);
      } else {
        setPre([]);
        setMessage('Prémouvement annulé : le coup est devenu illégal.');
        playSound('error');
      }
    }
  }, [applyMove, checkEnd, clockNow]);

  const humanMoveRef = useRef<((m: BoardMove, fromPremove?: boolean) => void) | null>(null);
  const humanMove = useCallback(
    (bm: BoardMove) => {
      const conf = cfg.current;
      if (!conf || resultRef.current) return;
      if (chess.current.turn() !== conf.color) return;
      const ply = chess.current.history().length;
      const planned = studyBook?.moves(chess.current.fen()) ?? [];
      const res = applyMove({ from: bm.from, to: bm.to, promotion: bm.promotion });
      if (!res) return;
      setMessage(null);
      // Hors du plan : on le dit après coup, sans annuler le coup.
      setOffPlan(planned.length && !planned.includes(res.m.san) ? { ply, san: planned[0] } : null);
      if (res.m.captured && 'nbrq'.includes(res.m.captured) && !chess.current.isAttacked(res.m.to, conf.color === 'w' ? 'b' : 'w') && Math.random() < 0.5) setBotSay(pick(SAY.oops));
      const tk = token.current;
      if (coachOn) void runCoach(res.before, res.m, ply, tk);
      if (checkEnd()) return;
      void botTurn();
    },
    [applyMove, checkEnd, botTurn, coachOn, runCoach, studyBook],
  );
  useEffect(() => {
    humanMoveRef.current = humanMove;
  }, [humanMove]);

  /* ---------- Démarrage ---------- */
  const start = useCallback(() => {
    const conf = cfg.current;
    if (!conf) return;
    token.current++;
    chess.current = new Chess(conf.startFen ?? START_FEN);
    startFen.current = chess.current.fen();
    grades.current = [];
    if (conf.resume) {
      for (const san of conf.resume.sans) if (!tryMove(chess.current, san)) break;
      grades.current = conf.resume.grades.slice(0, chess.current.history().length);
    }
    resultRef.current = null;
    setResult(null);
    setCoach(null);
    setEvalW(null);
    setHint(null);
    setMessage(null);
    setSavedId(null);
    setSaveError(null);
    setView(null);
    setPre([]);
    setThinking(false);
    setEngineDown(false);
    setOffPlan(null);
    setOffering(false);
    announced.current = false;
    lastOffer.current = -99;
    setBotSay(conf.resume ? 'On reprend là où on en était.' : pick(SAY.hello));
    const tc = conf.time;
    const rc = conf.resume?.clocks;
    // La pendule part au premier coup des Blancs ; une partie reprise repart du camp au trait.
    const running = tc ? (conf.resume ? chess.current.turn() : 'w') : null;
    clocks.current = { w: rc?.w ?? tc?.base ?? 0, b: rc?.b ?? tc?.base ?? 0, running, since: performance.now() };
    setClockView({ w: clocks.current.w, b: clocks.current.b, running });
    if (!conf.resume) clearOngoing();
    getEngine().newGame();
    getEngine().cancelAll();
    bump();
    if (chess.current.turn() !== conf.color) void botTurn();
  }, [botTurn, bump]);

  useEffect(() => {
    const tk = token;
    if (config) start();
    return () => {
      tk.current++;
    };
    // Une nouvelle configuration démarre une nouvelle partie.
  }, [config, start]);

  // Avant de quitter la page ou de passer à une autre application, on garde les pendules à jour.
  useEffect(() => {
    if (!config) return;
    const onHide = () => persist();
    const onVis = () => document.visibilityState === 'hidden' && persist();
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [config, persist]);

  // Tic des pendules.
  useEffect(() => {
    if (!config?.time) return;
    const id = setInterval(() => {
      const c = clocks.current;
      if (!c.running || resultRef.current) return;
      if (clockNow(c.running) <= 0) {
        const loser = c.running;
        c[loser] = 0;
        finish({ result: loser === 'w' ? '0-1' : '1-0', reason: loser === human ? 'Temps écoulé. Tu perds.' : 'Le bot a dépassé son temps. Tu gagnes.', termination: 'temps' });
      }
      setClockView({ w: clockNow('w'), b: clockNow('b'), running: c.running });
    }, 100);
    return () => clearInterval(id);
  }, [config, clockNow, finish, human]);

  /* ---------- Actions ---------- */
  const premove = useCallback((m: BoardMove) => {
    setPre([...premovesRef.current, m]);
    playSound('premove');
  }, []);
  const cancelPremoves = useCallback(() => setPre([]), []);

  const takeback = useCallback(() => {
    const conf = cfg.current;
    if (!conf || resultRef.current) return;
    token.current++;
    getEngine().cancelAll();
    setThinking(false);
    setPre([]);
    const c = chess.current;
    // Annule jusqu'à revenir au trait du joueur, en retirant au moins un de ses coups.
    let undone = 0;
    while (c.history().length && (undone === 0 || c.turn() !== conf.color)) {
      c.undo();
      undone++;
      if (c.turn() === conf.color && undone >= 1) break;
    }
    grades.current = grades.current.slice(0, c.history().length);
    setOffPlan(null);
    setCoach(null);
    setHint(null);
    setView(null);
    bump();
    persist();
    if (c.turn() !== conf.color) void botTurn();
  }, [bump, botTurn, persist]);

  const resign = useCallback(() => {
    if (!cfg.current || resultRef.current) return;
    finish({ result: human === 'w' ? '0-1' : '1-0', reason: 'Tu as abandonné.', termination: 'abandon' });
  }, [finish, human]);

  /** Proposition de nulle : Stockfish évalue la position, le bot accepte s'il n'a rien à espérer. */
  const offerDraw = useCallback(async () => {
    const conf = cfg.current;
    const c = chess.current;
    if (!conf || resultRef.current || offering || c.turn() !== conf.color) return;
    const ply = c.history().length;
    if (ply < 20) return setBotSay(pick(SAY.drawEarly));
    if (ply - lastOffer.current < 10) return setBotSay('Tu viens de demander. Joue encore quelques coups.');
    lastOffer.current = ply;
    setOffering(true);
    const tk = token.current;
    const fen = c.fen();
    try {
      const r = await getAnalysisEngine().search(fen, { depth: 12, multipv: 1 });
      if (tk !== token.current || fen !== chess.current.fen() || resultRef.current) return;
      const white = lineToWhite(r.lines[0], fen);
      if (r.lines[0] && acceptsDraw(conf.color === 'w' ? -white : white, ply)) finish({ result: '1/2-1/2', reason: `Nulle par accord : ${conf.bot.name} accepte ta proposition.`, termination: 'accord' });
      else setBotSay(pick(SAY.drawNo));
    } catch {
      setMessage('Le moteur ne répond pas. Réessaie dans un instant.');
    } finally {
      setOffering(false);
    }
  }, [finish, offering]);

  const askHint = useCallback(async () => {
    const conf = cfg.current;
    if (!conf || resultRef.current || chess.current.turn() !== conf.color) return;
    if (hint?.stage === 1) return setHint({ ...hint, stage: 2 });
    const fen = chess.current.fen();
    const r = await getAnalysisEngine().search(fen, { depth: 14, multipv: 1 });
    if (fen !== chess.current.fen() || !r.best) return;
    setHint({ stage: 1, from: r.best.slice(0, 2), to: r.best.slice(2, 4) });
  }, [hint]);

  /* ---------- Vue ---------- */
  const history = snap.history;
  const ply = view ?? history.length;
  const viewFen = view == null ? snap.fen : view === 0 ? snap.startFen : history[view - 1].after;
  // Position affichée : les prémouvements y sont déjà joués, comme sur chess.com.
  const displayFen = useMemo(() => {
    if (view != null || !premoves.length) return viewFen;
    const map = piecesFromFen(viewFen);
    for (const p of premoves) {
      const piece = map.get(p.from);
      if (!piece) continue;
      map.delete(p.from);
      map.set(p.to, p.promotion ? { type: p.promotion, color: piece.color } : piece);
      if (piece.type === 'k' && Math.abs(p.from.charCodeAt(0) - p.to.charCodeAt(0)) === 2) {
        const rank = p.from[1];
        const [rf, rt] = p.to[0] === 'g' ? ['h', 'f'] : ['a', 'd'];
        const rook = map.get(rf + rank);
        if (rook) {
          map.delete(rf + rank);
          map.set(rt + rank, rook);
        }
      }
    }
    const parts = viewFen.split(' ');
    parts[0] = fenBoard(map);
    return parts.join(' ');
  }, [viewFen, premoves, view]);

  const last = ply > 0 ? history[ply - 1] : null;
  const mat = material(viewFen);

  return {
    human,
    botColor,
    fen: displayFen,
    liveFen: snap.fen,
    sans: history.map((m) => m.san),
    ply,
    setView: (p: number | null) => setView(p == null || p >= history.length ? null : Math.max(0, p)),
    viewing: view != null,
    lastMove: last ? ([last.from, last.to] as [string, string]) : null,
    turn: (snap.fen.split(' ')[1] ?? 'w') as 'w' | 'b',
    premoves,
    premove,
    cancelPremoves,
    humanMove,
    thinking,
    result,
    coach,
    grades: snap.grades,
    evalW,
    hint,
    askHint,
    offerDraw,
    offering,
    offPlan,
    /** Coups du guide dans la position actuelle (vide hors du répertoire). */
    planMoves: studyBook && !result ? studyBook.moves(snap.fen) : [],
    takeback,
    resign,
    restart: () => {
      const conf = cfg.current;
      if (conf?.resume) cfg.current = { ...conf, resume: undefined };
      start();
    },
    retrySave,
    pgn,
    engineDown,
    retryBot: () => {
      setMessage(null);
      setEngineDown(false);
      void botTurn();
    },
    message,
    botSay,
    savedId,
    saveError,
    material: mat,
    clock: (side: 'w' | 'b') => (config?.time ? clockView[side] : null),
    clockRunning: (side: 'w' | 'b') => clockView.running === side && !result,
    startFen: snap.startFen,
  };
}
