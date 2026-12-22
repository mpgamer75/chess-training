// Types du contenu d'échecs. Les coups sont en SAN anglaise (K, Q, R, B, N) ; l'affichage passe par fr().

export type Color = 'w' | 'b';
/** Flèche : [case de départ, case d'arrivée, couleur]. g = vert, r = rouge, b = bleu, y = jaune. */
export type Arrow = [string, string, ArrowColor?];
export type ArrowColor = 'g' | 'r' | 'b' | 'y';

/**
 * Position de départ. `start`, une FEN, ou une référence :
 * `GAME:<id>:<n>` (n demi-coups d'une partie célèbre), `OPEN:<id>:<n>` (d'une ouverture), `OPEN0:<coups SAN>`.
 */
export type FenRef = string;

export interface Opening {
  id: string;
  name: string;
  eco: string;
  cat: 'e4e5' | 'semi' | 'd4' | 'gambit' | 'piege';
  side: Color;
  moves: string;
  idea: string;
  plans: string[];
  /** Commentaire affiché après le demi-coup d'indice donné (0 = après le premier coup). */
  notes: Record<string, string>;
}

/* ---------- Guides des systèmes d'ouverture ---------- */

export interface GuideChapter {
  id: string;
  /** montage, plan, variante : jouables à l'entraînement. piege : gagne. eviter : perd. partie : partie modèle. */
  kind: 'montage' | 'plan' | 'variante' | 'piege' | 'eviter' | 'partie';
  title: string;
  /** Coups joués avant le chapitre : la position de départ affichée. */
  pre?: string;
  moves: string;
  intro: string[];
  /** Indexé par demi-coup de `moves`, en partant de 0. */
  notes: Record<string, string>;
  /** Flèches montrées avant le premier coup. */
  arrows?: Arrow[];
  result?: string;
}

export interface OpeningGuide {
  id: string;
  name: string;
  side: Color;
  eco: string;
  level: 'Débutant' | 'Intermédiaire';
  /** Ligne correspondante de OPENINGS, s'il y en a une. */
  opening?: string;
  tagline: string;
  idea: string;
  strengths: string[];
  weaknesses: string[];
  /** Les pièces à placer, dans l'ordre. */
  setup: { piece: string; why: string }[];
  mistakes: string[];
  chapters: GuideChapter[];
}

export interface MatePattern {
  id: string;
  name: string;
  lvl: number;
  desc: string;
  fen: FenRef;
  sol: string[];
  /** Vrai si la solution n'est pas un mat immédiat (le dernier coup ne mate pas). */
  seq?: boolean;
}

export interface FamousGame {
  id: string;
  name: string;
  w: string;
  b: string;
  ev: string;
  res: string;
  moves: string;
  sum: string;
  notes: Record<string, string>;
}

export interface ConstructedMate {
  id: string;
  name: string;
  open: string;
  lvl: number;
  pre?: string;
  game?: string;
  cut?: number;
  sol: string[];
  desc: string;
  /** Absent quand la construction reprend une partie célèbre (ses propres notes servent). */
  notes?: Record<string, string>;
  recog: string[];
}

/* ---------- Leçons interactives ---------- */

export interface DemoMove {
  /** Coup en SAN. */
  san: string;
  /** Ce que dit le professeur après ce coup. */
  say: string;
  arrows?: Arrow[];
  /** Cases à entourer après ce coup. */
  marks?: string[];
}

export type LessonStep =
  | {
      kind: 'text';
      title: string;
      /** Paragraphes. `**gras**` autorisé. */
      body: string[];
      /** Position d'illustration, facultative. */
      fen?: FenRef;
      arrows?: Arrow[];
      marks?: string[];
    }
  | {
      kind: 'demo';
      title: string;
      fen: FenRef;
      intro: string;
      orientation?: Color;
      moves: DemoMove[];
      /** Flèches visibles avant le premier coup. */
      arrows?: Arrow[];
      marks?: string[];
    }
  | {
      kind: 'quiz';
      title: string;
      question: string;
      fen?: FenRef;
      arrows?: Arrow[];
      options: { text: string; correct: boolean; why: string }[];
    }
  | {
      kind: 'puzzle';
      title: string;
      fen: FenRef;
      /** Consigne, à l'impératif : « Gagne la dame noire. » */
      goal: string;
      /** Coups alternés joueur / ordinateur, en SAN. Le premier est au trait de la FEN. */
      solution: string[];
      /** Premiers coups acceptés en plus de solution[0] (ils doivent mener au même résultat). */
      accept?: string[];
      /** Indices du plus vague au plus précis. */
      hints: string[];
      /** Explication affichée après la réussite. */
      explain: string;
    }
  | {
      kind: 'practice';
      title: string;
      fen: FenRef;
      goal: string;
      /** Condition de réussite contre Stockfish à pleine force. */
      win: 'mate' | 'promote' | 'draw' | 'hold';
      /** Limite de coups du joueur (facultative). */
      maxMoves?: number;
      tips: string[];
    };

export type LessonUnit = 'Les bases' | 'Ouverture' | 'Tactique' | 'Stratégie' | 'Finales';

export interface Lesson {
  id: string;
  title: string;
  unit: LessonUnit;
  level: 'Débutant' | 'Intermédiaire' | 'Avancé';
  /** Durée estimée en minutes. */
  minutes: number;
  /** Une phrase : ce que l'on saura faire après la leçon. */
  summary: string;
  steps: LessonStep[];
}

/* ---------- Exercices ---------- */

export type TacticTheme =
  | 'Mat en 1'
  | 'Mat en 2'
  | 'Mat en 3'
  | 'Fourchette'
  | 'Clouage'
  | 'Enfilade'
  | 'Attaque à la découverte'
  | 'Double échec'
  | 'Déviation'
  | 'Attraction'
  | 'Élimination du défenseur'
  | 'Pièce en prise'
  | 'Piège'
  | 'Finale';

export interface Tactic {
  id: string;
  theme: TacticTheme;
  /** Difficulté, sur l'échelle Elo. */
  rating: number;
  fen: FenRef;
  /** Coups alternés joueur / adversaire, en SAN. */
  solution: string[];
  /** Premiers coups acceptés en plus de solution[0]. */
  accept?: string[];
  goal: string;
  hint: string;
  explain: string;
}
