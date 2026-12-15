// Bots calibrés en Elo.
// - De 1320 à 3190 : Stockfish limite lui-même sa force (UCI_LimitStrength + UCI_Elo), calibration faite par
//   l'équipe Stockfish contre des moteurs de référence. On garde un temps de réflexion proche d'une partie rapide.
// - Sous 1320 : Stockfish ne descend pas plus bas. On simule un joueur débutant : recherche courte en MultiPV,
//   choix au hasard pondéré par la perte (softmax), et une probabilité de coup quelconque qui baisse avec l'Elo.
//   Ces paramètres sont vérifiés par tests/ladder (npm run test:ladder) : chaque bot doit battre le précédent.
import { Chess } from 'chess.js';
import type { Engine, EngineLine } from './engine/uci';
import { OPENINGS } from '@/content/openings';
import { MATE_SCORE, moveToUci, tryMove } from './chess';

export interface Bot {
  id: string;
  name: string;
  elo: number;
  /** Une phrase sur sa façon de jouer. */
  style: string;
  /** Ouvertures préférées (ids de OPENINGS) quand il a les Blancs, puis les Noirs. */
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
  { id: 'camille', name: 'Camille', elo: 800, initials: 'C', hue: 160, style: 'Développe ses pièces, mais rate encore des fourchettes.', book: { w: ['italienne'], b: ['scandinave'] } },
  { id: 'mathis', name: 'Mathis', elo: 1000, initials: 'M', hue: 265, style: 'Joueur de club débutant : solide dans l\'ouverture, fragile en finale.', book: { w: ['italienne', 'londres'], b: ['francaise', 'gdr'] } },
  { id: 'chloe', name: 'Chloé', elo: 1200, initials: 'C', hue: 300, style: 'Tactique et rapide. Elle punit les pièces non défendues.', book: { w: ['ecossaise', 'evans'], b: ['sicdragon', 'scandinave'] } },
  { id: 'antoine', name: 'Antoine', elo: 1400, initials: 'A', hue: 45, style: 'Joue les gambits et cherche l\'attaque sur le roi.', book: { w: ['roi', 'danois', 'morra'], b: ['budapest', 'sicdragon'] } },
  { id: 'sofia', name: 'Sofia', elo: 1600, initials: 'S', hue: 190, style: 'Positionnelle, patiente, très bonne en finale de tours.', book: { w: ['gdr', 'anglaise'], b: ['carokann', 'slave'] } },
  { id: 'julien', name: 'Julien', elo: 1800, initials: 'J', hue: 120, style: 'Fort joueur de club. Prépare ses ouvertures en profondeur.', book: { w: ['espagnole'], b: ['sicnajdorf', 'nimzo'] } },
  { id: 'margaux', name: 'Margaux', elo: 2000, initials: 'M', hue: 0, style: 'Niveau expert. Calcule juste et convertit ses avantages.', book: { w: ['espagnole', 'gdr'], b: ['berlinoise', 'estind'] } },
  { id: 'yanis', name: 'Yanis', elo: 2200, initials: 'Y', hue: 230, style: 'Niveau maître. Presque aucune erreur tactique.', book: { w: ['espagnole', 'anglaise'], b: ['sicnajdorf', 'nimzo'] } },
  { id: 'elise', name: 'Élise', elo: 2500, initials: 'É', hue: 280, style: 'Niveau grand maître. Il faut une partie très propre pour tenir.', book: { w: ['espagnole', 'gdr'], b: ['berlinoise', 'slave'] } },
  { id: 'sf2800', name: 'Stockfish 2800', elo: 2800, initials: 'SF', hue: 215, style: 'Stockfish bridé au niveau des meilleurs joueurs du monde.' },
  { id: 'sfmax', name: 'Stockfish 19', elo: 3190, initials: 'SF', hue: 215, style: 'La force maximale autorisée par Stockfish en mode limité (3190).' },
];

export const findBot = (id: string) => BOTS.find((b) => b.id === id) ?? BOTS[4];

export interface WeakParams {
  depth: number;
  multipv: number;
  /** Température du softmax, en centipions. */
  temperature: number;
  /** Probabilité de jouer un coup légal quelconque. */
  random: number;
}

/** Paramètres du joueur simulé sous 1320, interpolés entre des points calibrés. */
export function weakParams(elo: number): WeakParams {
  // Ancré sur Stockfish UCI_Elo 1320 (700 ms par coup) : le point 1320 y marque 5 sur 10 (tests/ladder/anchor.test.ts).
  const pts: [number, WeakParams][] = [
    [250, { depth: 1, multipv: 14, temperature: 420, random: 0.38 }],
    [400, { depth: 1, multipv: 12, temperature: 330, random: 0.28 }],
    [600, { depth: 1, multipv: 10, temperature: 260, random: 0.2 }],
    [800, { depth: 1, multipv: 8, temperature: 200, random: 0.14 }],
    [1000, { depth: 2, multipv: 8, temperature: 160, random: 0.1 }],
    [1200, { depth: 2, multipv: 7, temperature: 120, random: 0.07 }],
    [1320, { depth: 3, multipv: 6, temperature: 90, random: 0.05 }],
  ];
  if (elo <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (elo <= pts[i][0]) {
      const [e0, a] = pts[i - 1];
      const [e1, b] = pts[i];
      const t = (elo - e0) / (e1 - e0);
      const lerp = (x: number, y: number) => x + (y - x) * t;
      return { depth: Math.round(lerp(a.depth, b.depth)), multipv: Math.round(lerp(a.multipv, b.multipv)), temperature: lerp(a.temperature, b.temperature), random: lerp(a.random, b.random) };
    }
  }
  return pts[pts.length - 1][1];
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

/** Coup de livre si la partie suit encore une des ouvertures préférées du bot. */
export function bookMove(bot: Bot, sans: string[], color: 'w' | 'b', rnd: number): string | null {
  const prefs = bot.book?.[color] ?? [];
  const lines = OPENINGS.filter((o) => prefs.includes(o.id)).map((o) => o.moves.split(' '));
  const candidates = new Set<string>();
  for (const mv of lines) {
    if (mv.length <= sans.length) continue;
    if (sans.every((s, i) => mv[i] === s)) candidates.add(mv[sans.length]);
  }
  const arr = [...candidates];
  return arr.length ? arr[Math.floor(rnd * arr.length)] : null;
}

/** Temps de réflexion « humain » en millisecondes (au moins 750 ms : l'ancienne version était jugée trop rapide). */
export function thinkTime(elo: number, legalCount: number, rnd: number): number {
  const base = elo < 1000 ? 900 : elo < 1800 ? 1200 : 1500;
  const busy = legalCount <= 2 ? 0.5 : 1;
  return Math.round(Math.max(750, base * busy * (0.6 + rnd * 0.9)));
}

/** Choisit le coup du bot (UCI). `rng` est injectable pour les tests. */
export async function pickBotMove(engine: Engine, fen: string, sans: string[], bot: Bot, rng: () => number = Math.random, opts: { movetime?: number } = {}): Promise<string | null> {
  const c = new Chess(fen);
  const legal = c.moves({ verbose: true });
  if (!legal.length) return null;
  const color = c.turn();
  if (sans.length < 16 && bot.book) {
    const san = bookMove(bot, sans, color, rng());
    if (san) {
      const m = tryMove(new Chess(fen), san);
      if (m) return moveToUci(m);
    }
  }
  if (bot.elo >= 1320) {
    const movetime = opts.movetime ?? (bot.elo >= 2600 ? 1500 : bot.elo >= 2000 ? 1000 : 700);
    const r = await engine.search(fen, { movetime, elo: bot.elo >= 3190 ? 3190 : bot.elo, multipv: 1 });
    return r.best ?? moveToUci(legal[0]);
  }
  const p = weakParams(bot.elo);
  if (rng() < p.random) {
    // Même un débutant prend souvent une pièce gratuite qui se présente : la moitié des coups « quelconques » sont des prises.
    const caps = legal.filter((m) => m.captured);
    const pool = caps.length && rng() < 0.5 ? caps : legal;
    return moveToUci(pool[Math.floor(rng() * pool.length)]);
  }
  const r = await engine.search(fen, { depth: p.depth, multipv: Math.min(p.multipv, legal.length), skill: 20 });
  return softmaxPick(r.lines, p.temperature, rng()) ?? r.best ?? moveToUci(legal[0]);
}
