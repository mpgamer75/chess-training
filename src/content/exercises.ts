// Tous les exercices de l'onglet Exercices : tactiques classées, puzzles des leçons, motifs de mat.
import type { Lesson, Tactic, TacticTheme } from './types';
import { TACTICS } from './tactics';
import { LESSONS } from './lessons';
import { MATES } from './mates';

export interface Exercise extends Tactic {
  source: string;
}

/** Thème des leçons de tactique : le motif enseigné par la leçon. */
const LESSON_THEME: Partial<Record<string, TacticTheme>> = {
  fourchette: 'Fourchette',
  clouage: 'Clouage',
  enfilade: 'Enfilade',
  decouverte: 'Attaque à la découverte',
  deviation: 'Déviation',
  elimination: 'Élimination du défenseur',
  pieges: 'Piège',
};
/** Thème des autres leçons quand le puzzle ne finit pas par un mat. */
const LESSON_FALLBACK: Partial<Record<string, TacticTheme>> = { mineures: 'Fourchette', pions: 'Finale' };
const LEVEL_BASE: Record<Lesson['level'], number> = { Débutant: 600, Intermédiaire: 1100, Avancé: 1500 };

/** Thème d'un puzzle de leçon : motif tactique de la leçon, sinon mat en N si le dernier coup mate, sinon thème de la leçon ou de l'unité. */
export function lessonTheme(lesson: Pick<Lesson, 'id' | 'unit'>, solution: string[]): TacticTheme {
  const motif = LESSON_THEME[lesson.id];
  if (motif) return motif;
  if (solution[solution.length - 1]?.endsWith('#')) {
    const n = Math.ceil(solution.length / 2);
    if (n <= 3) return `Mat en ${n}` as TacticTheme;
  }
  return LESSON_FALLBACK[lesson.id] ?? (lesson.unit === 'Finales' ? 'Finale' : 'Pièce en prise');
}

/** Difficulté d'un puzzle de leçon : niveau de la leçon, longueur de la solution, rang dans la leçon. */
export function lessonRating(level: Lesson['level'], solution: string[], rank: number) {
  const playerMoves = Math.ceil(solution.length / 2);
  return LEVEL_BASE[level] + 150 * (playerMoves - 1) + 30 * rank;
}

export const EXERCISES: Exercise[] = [
  ...TACTICS.map((t) => ({ ...t, source: 'Tactique' })),
  ...LESSONS.flatMap((l) => {
    let rank = 0;
    return l.steps.flatMap((s, i) =>
      s.kind === 'puzzle'
        ? [{ id: `${l.id}-${i}`, theme: lessonTheme(l, s.solution), rating: lessonRating(l.level, s.solution, rank++), fen: s.fen, solution: s.solution, accept: s.accept, goal: s.goal, hint: s.hints[0], explain: s.explain, source: `Leçon : ${l.title}` }]
        : [],
    );
  }),
  ...MATES.filter((m) => !m.seq).map((m) => ({
    id: `mat-${m.id}`,
    theme: (m.sol.length === 1 ? 'Mat en 1' : m.sol.length === 3 ? 'Mat en 2' : 'Mat en 3') as Tactic['theme'],
    rating: 400 + m.lvl * 350,
    fen: m.fen,
    solution: m.sol,
    goal: 'Trouve le mat.',
    hint: m.desc.split('.')[0] + '.',
    explain: m.desc,
    source: m.name,
  })),
];
