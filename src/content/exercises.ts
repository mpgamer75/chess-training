// Tous les exercices de l'onglet Exercices : tactiques classées, puzzles des leçons, motifs de mat.
import type { Tactic } from './types';
import { TACTICS } from './tactics';
import { LESSONS } from './lessons';
import { MATES } from './mates';

export interface Exercise extends Tactic {
  source: string;
}

export const EXERCISES: Exercise[] = [
  ...TACTICS.map((t) => ({ ...t, source: 'Tactique' })),
  ...LESSONS.flatMap((l) =>
    l.steps.flatMap((s, i) =>
      s.kind === 'puzzle'
        ? [{ id: `${l.id}-${i}`, theme: 'Pièce en prise' as const, rating: l.level === 'Débutant' ? 700 : l.level === 'Intermédiaire' ? 1200 : 1700, fen: s.fen, solution: s.solution, accept: s.accept, goal: s.goal, hint: s.hints[0], explain: s.explain, source: `Leçon : ${l.title}` }]
        : [],
    ),
  ),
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
