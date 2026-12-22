// Bots calibrés en Elo.
// - De 1320 à 3190 : Stockfish limite lui-même sa force (UCI_LimitStrength + UCI_Elo), calibration faite par
//   l'équipe Stockfish contre des moteurs de référence. On garde un temps de réflexion proche d'une partie rapide.
// - Sous 1320 : Stockfish ne descend pas plus bas. On simule un joueur débutant : recherche courte en MultiPV,
//   choix au hasard pondéré par la perte (softmax), et des fautes « humaines » dont la fréquence baisse avec l'Elo.
//   Une faute humaine n'est pas un coup au hasard : le bot joue un coup naturel (prise, échec, développement, centre)
//   sans regarder la réponse adverse. Il prend les pièces offertes et voit les mats en un, mais laisse des pièces en prise.
//   Ces paramètres sont vérifiés par tests/ladder (npm run test:ladder) : chaque bot doit battre le précédent.
import { Chess, type Square } from 'chess.js';
import type { Engine, EngineLine, SearchOptions } from './engine/uci';
import { LineBook, repertoireLines } from './lineBook';
import { MATE_SCORE, moveToUci, tryMove, turnOf } from './chess';

export interface Bot {
  id: string;
  name: string;
  elo: number;
  /** Une phrase sur sa façon de jouer. */
  style: string;
  /** Répertoire avec les Blancs, puis les Noirs : lignes de OPENINGS ou guides (« guide:londres »). */
  book?: { w?: string[]; b?: string[] };
  /** Initiales affichées dans l'avatar. */
  initials: string;
  /** Teinte de l'avatar, en degrés. */
  hue: number;
}

export const BOTS: Bot[] = [
  { id: 'leo', name: 'Léo', elo: 250, initials: 'L', hue: 205, style: "Vient d'apprendre la marche des pièces. Laisse souvent des pièces en prise." },
  { id: 'ines', name: 'Inès', elo: 400, initials: 'I', hue: 340, style: 'Attaque tout ce qui bouge, oublie parfois de défendre.' },
  { id: 'hugo', name: 'Hugo', elo: 600, initials: 'H', hue: 25, style: 'Connaît le coup du berger et aime sortir sa dame tôt.', book: { w: ['berger'] } },
  { id: 'camille', name: 'Camille', elo: 800, initials: 'C', hue: 160, style: 'Développe ses pièces, mais rate encore des fourchettes.', book: { w: ['italienne', 'guide:colle'], b: ['scandinave'] } },
  { id: 'mathis', name: 'Mathis', elo: 1000, initials: 'M', hue: 265, style: 'Joueur de club débutant : solide dans l\'ouverture, fragile en finale.', book: { w: ['italienne', 'guide:londres'], b: ['francaise', 'gdr', 'guide:scandinave'] } },
  { id: 'chloe', name: 'Chloé', elo: 1200, initials: 'C', hue: 300, style: 'Tactique et rapide. Elle punit les pièces non défendues.', book: { w: ['ecossaise', 'evans'], b: ['sicdragon', 'guide:est-indien'] } },
  { id: 'antoine', name: 'Antoine', elo: 1400, initials: 'A', hue: 45, style: 'Joue les gambits et cherche l\'attaque sur le roi.', book: { w: ['roi', 'danois', 'morra'], b: ['budapest', 'sicdragon'] } },
  { id: 'sofia', name: 'Sofia', elo: 1600, initials: 'S', hue: 190, style: 'Positionnelle, patiente, très bonne en finale de tours.', book: { w: ['gdr', 'anglaise', 'guide:attaque-est-indienne'], b: ['guide:caro-kann', 'slave'] } },
  { id: 'julien', name: 'Julien', elo: 1800, initials: 'J', hue: 120, style: 'Fort joueur de club. Prépare ses ouvertures en profondeur.', book: { w: ['espagnole'], b: ['sicnajdorf', 'nimzo'] } },
  { id: 'margaux', name: 'Margaux', elo: 2000, initials: 'M', hue: 0, style: 'Niveau expert. Calcule juste et convertit ses avantages.', book: { w: ['espagnole', 'gdr'], b: ['berlinoise', 'estind'] } },
  { id: 'yanis', name: 'Yanis', elo: 2200, initials: 'Y', hue: 230, style: 'Niveau maître. Presque aucune erreur tactique.', book: { w: ['espagnole', 'anglaise'], b: ['sicnajdorf', 'nimzo'] } },
  { id: 'elise', name: 'Élise', elo: 2500, initials: 'É', hue: 280, style: 'Niveau grand maître. Il faut une partie très propre pour tenir.', book: { w: ['espagnole', 'gdr'], b: ['berlinoise', 'slave'] } },
  { id: 'sf2800', name: 'Stockfish 2800', elo: 2800, initials: 'SF', hue: 215, style: 'Stockfish bridé au niveau des meilleurs joueurs du monde.' },
  { id: 'sfmax', name: 'Stockfish 19', elo: 3190, initials: 'SF', hue: 215, style: 'La force maximale autorisée par Stockfish en mode limité (3190).' },
];

export const CUSTOM_MIN = 250;
export const CUSTOM_MAX = 3190;
/** Bot sur mesure : n'importe quel Elo entre 250 et 3190, avec les mêmes réglages que les autres. */
export function customBot(elo: number): Bot {
  const e = Math.round(Math.min(CUSTOM_MAX, Math.max(CUSTOM_MIN, elo)));
  return { id: `custom-${e}`, name: 'Bot sur mesure', elo: e, initials: 'SM', hue: 215, style: 'Joue exactement à la force que tu choisis, sans ouverture préférée.' };
}
export const isCustom = (id: string) => id.startsWith('custom-');
export function findBot(id: string): Bot {
  const m = id.match(/^custom-(\d{2,4})$/);
  return m ? customBot(+m[1]) : (BOTS.find((b) => b.id === id) ?? BOTS[4]);
}

export interface WeakParams {
  depth: number;
  multipv: number;
  /** Température du softmax, en centipions. */
  temperature: number;
  /** Probabilité de jouer un coup « humain » qui ne regarde pas la réponse adverse (faute de débutant). */
  mistake: number;
  /** Bruit ajouté au choix du coup humain, en centièmes de pion. */
  noise: number;
  /** Probabilité de remarquer qu'une pièce va rester en prise avant de la jouer. */
  care: number;
}

/** Paramètres du joueur simulé sous 1320, interpolés entre des points calibrés. */
export function weakParams(elo: number): WeakParams {
  // Ancré sur Stockfish UCI_Elo 1320 (700 ms par coup) : tests/ladder/anchor.test.ts.
  // Comparé à l'ancienne version (coups au hasard) par tests/ladder/versus-old.test.ts : un peu plus fort à Elo égal.
  // Recherche (profondeur, MultiPV, température) reprise de la version calibrée précédente ; la fréquence des fautes
  // humaines est réglée pour que chaque point batte l'ancienne version au même Elo avec environ 60 à 65 % des points.
  const pts: [number, WeakParams][] = [
    [250, { depth: 1, multipv: 14, temperature: 420, mistake: 0.85, noise: 160, care: 0.1 }],
    [400, { depth: 1, multipv: 12, temperature: 330, mistake: 0.67, noise: 140, care: 0.2 }],
    [600, { depth: 1, multipv: 10, temperature: 260, mistake: 0.48, noise: 120, care: 0.3 }],
    [800, { depth: 1, multipv: 8, temperature: 200, mistake: 0.22, noise: 100, care: 0.45 }],
    [1000, { depth: 2, multipv: 8, temperature: 160, mistake: 0.16, noise: 80, care: 0.6 }],
    [1200, { depth: 2, multipv: 7, temperature: 120, mistake: 0.14, noise: 60, care: 0.75 }],
    [1320, { depth: 3, multipv: 6, temperature: 90, mistake: 0.09, noise: 50, care: 0.85 }],
  ];
  if (elo <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (elo <= pts[i][0]) {
      const [e0, a] = pts[i - 1];
      const [e1, b] = pts[i];
      const t = (elo - e0) / (e1 - e0);
      const lerp = (x: number, y: number) => x + (y - x) * t;
      return {
        depth: Math.round(lerp(a.depth, b.depth)),
        multipv: Math.round(lerp(a.multipv, b.multipv)),
        temperature: lerp(a.temperature, b.temperature),
        mistake: lerp(a.mistake, b.mistake),
        noise: lerp(a.noise, b.noise),
        care: lerp(a.care, b.care),
      };
    }
  }
  return pts[pts.length - 1][1];
}

const VALUE: Record<string, number> = { p: 100, n: 300, b: 310, r: 500, q: 900, k: 0 };
const CENTER = new Set(['d4', 'e4', 'd5', 'e5']);
const NEAR_CENTER = new Set(['c3', 'd3', 'e3', 'f3', 'c4', 'f4', 'c5', 'f5', 'c6', 'd6', 'e6', 'f6']);

/** La pièce posée en `sq` peut-elle être prise avec profit au coup suivant ? Vue simple : attaquée et non défendue, ou attaquée par moins cher. */
function hangs(c: Chess, sq: Square, value: number): boolean {
  const me = c.get(sq)?.color;
  if (!me) return false;
  const them = me === 'w' ? 'b' : 'w';
  const attackers = c.attackers(sq, them);
  if (!attackers.length) return false;
  if (!c.isAttacked(sq, me)) return true;
  const cheapest = Math.min(...attackers.map((a) => VALUE[c.get(a)?.type ?? 'q']));
  return cheapest < value;
}

/**
 * Coup « humain » d'un débutant : il cherche ce que son coup lui rapporte tout de suite (prise, mat, échec, promotion,
 * développement, centre) mais ne regarde pas la réponse adverse, sauf s'il fait attention (`care`). Fonction pure, testée.
 */
export function humanMove(fen: string, p: Pick<WeakParams, 'noise' | 'care'>, rng: () => number): string | null {
  const c = new Chess(fen);
  const legal = c.moves({ verbose: true });
  if (!legal.length) return null;
  const opening = c.moveNumber() <= 10;
  const careful = rng() < p.care;
  let best: string | null = null;
  let bestScore = -Infinity;
  for (const m of legal) {
    let score = 0;
    if (m.captured) score += VALUE[m.captured];
    if (m.promotion) score += VALUE[m.promotion] - 100;
    const after = new Chess(fen);
    after.move(m);
    if (after.isCheckmate()) score += 100000;
    else if (after.isStalemate()) score -= 50; // un débutant ne voit pas toujours le pat, mais ne le cherche pas
    else if (after.inCheck()) score += 45;
    if (opening) {
      const back = m.color === 'w' ? '1' : '8';
      if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === back) score += 35;
      if (m.flags.includes('k') || m.flags.includes('q')) score += 60;
      if (m.piece === 'k' && !m.flags.includes('k') && !m.flags.includes('q')) score -= 60;
      if (m.piece === 'q' && c.moveNumber() <= 4) score -= 15;
    }
    if (CENTER.has(m.to) && (m.piece === 'p' || m.piece === 'n')) score += 25;
    else if (NEAR_CENTER.has(m.to) && m.piece !== 'k') score += 8;
    if (careful && hangs(after, m.to as Square, VALUE[m.promotion ?? m.piece])) score -= VALUE[m.promotion ?? m.piece];
    score += rng() * p.noise;
    if (score > bestScore) {
      bestScore = score;
      best = moveToUci(m);
    }
  }
  return best;
}

/** Coup du joueur simulé (sous 1320) : faute humaine ou choix pondéré parmi les meilleurs coups de Stockfish. */
export async function weakMove(engine: Engine, fen: string, p: WeakParams, rng: () => number = Math.random, history?: SearchOptions['history']): Promise<string | null> {
  const c = new Chess(fen);
  const legal = c.moves({ verbose: true });
  if (!legal.length) return null;
  // La faute humaine trouve quand même les mats en un et les prises gratuites, comme un vrai débutant.
  if (rng() < p.mistake) return humanMove(fen, p, rng);
  const r = await engine.search(fen, { depth: p.depth, multipv: Math.min(p.multipv, legal.length), skill: 20, history });
  return softmaxPick(r.lines, p.temperature, rng()) ?? r.best ?? moveToUci(legal[0]);
}

const lineCp = (l: EngineLine) => (l.mate != null ? (l.mate > 0 ? MATE_SCORE - l.mate * 10 : -MATE_SCORE - l.mate * 10) : (l.cp ?? 0));

/** Choix pondéré : chaque coup a un poids exp(-(perte)/T). Fonction pure, testée. */
export function softmaxPick(lines: EngineLine[], temperature: number, rnd: number): string | null {
  const ok = lines.filter((l) => l.pv[0]);
  if (!ok.length) return null;
  const best = Math.max(...ok.map(lineCp));
  const w = ok.map((l) => Math.exp(-Math.min(3000, best - lineCp(l)) / Math.max(1, temperature)));
  const sum = w.reduce((a, b) => a + b, 0);
  let x = rnd * sum;
  for (let i = 0; i < ok.length; i++) {
    x -= w[i];
    if (x <= 0) return ok[i].pv[0];
  }
  return ok[ok.length - 1].pv[0];
}

const books = new Map<string, LineBook>();
function repertoire(refs: string[]): LineBook {
  const k = refs.join(',');
  let b = books.get(k);
  if (!b) books.set(k, (b = new LineBook(repertoireLines(refs))));
  return b;
}

/** Coup de répertoire si la position s'y trouve encore (transpositions comprises). */
export function bookMove(bot: Bot, fen: string, rnd: number): string | null {
  const refs = bot.book?.[turnOf(fen)] ?? [];
  return refs.length ? repertoire(refs).pick(fen, rnd) : null;
}

/**
 * Temps de réflexion « humain » en millisecondes (au moins 750 ms : l'ancienne version était jugée trop rapide).
 * Avec une pendule, le bot accélère quand il lui reste peu de temps, comme un joueur en zeitnot.
 */
export function thinkTime(elo: number, legalCount: number, rnd: number, clockMs?: number | null): number {
  const base = elo < 1000 ? 900 : elo < 1800 ? 1200 : 1500;
  const busy = legalCount <= 2 ? 0.5 : 1;
  const t = Math.round(Math.max(750, base * busy * (0.6 + rnd * 0.9)));
  return clockMs == null || clockMs > 45_000 ? t : Math.max(120, Math.min(t, Math.round(clockMs / 40)));
}

export interface PickOptions {
  movetime?: number;
  /** Position de départ et coups joués, pour que le bot voie les répétitions. */
  history?: SearchOptions['history'];
  /** Ouverture imposée (entraînement) : le bot suit ces lignes tant que la position s'y trouve. */
  study?: string | null;
  /** Temps restant à sa pendule. */
  clockMs?: number | null;
}

/** Choisit le coup du bot (UCI). `rng` est injectable pour les tests. */
export async function pickBotMove(engine: Engine, fen: string, sans: string[], bot: Bot, rng: () => number = Math.random, opts: PickOptions = {}): Promise<string | null> {
  const c = new Chess(fen);
  const legal = c.moves({ verbose: true });
  if (!legal.length) return null;
  const booked = opts.study ? repertoire([opts.study]).pick(fen, rng()) : null;
  const san = booked ?? (sans.length < 16 ? bookMove(bot, fen, rng()) : null);
  const m = san && tryMove(new Chess(fen), san);
  if (m) return moveToUci(m);
  if (bot.elo >= 1320) {
    const full = opts.movetime ?? (bot.elo >= 2600 ? 1500 : bot.elo >= 2000 ? 1000 : 700);
    const movetime = opts.clockMs == null ? full : Math.max(60, Math.min(full, Math.round(opts.clockMs / 40)));
    const r = await engine.search(fen, { movetime, elo: bot.elo, multipv: 1, history: opts.history });
    return r.best ?? moveToUci(legal[0]);
  }
  return weakMove(engine, fen, weakParams(bot.elo), rng, opts.history);
}

/**
 * Le bot accepte-t-il la nulle ? `cp` : évaluation de son point de vue, `ply` : demi-coups joués.
 * Il accepte s'il est moins bien, ou si la partie est équilibrée après 30 coups. Il refuse toujours avant le 10e coup.
 */
export function acceptsDraw(cp: number, ply: number): boolean {
  if (ply < 20) return false;
  if (cp <= -80) return true;
  return ply >= 60 && cp <= 40;
}
