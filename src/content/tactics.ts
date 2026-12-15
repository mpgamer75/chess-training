import type { Tactic } from './types';

// Exercices tactiques classés par thème et par difficulté (Elo d'exercice approximatif).
// Chaque position est vérifiée par tests/unit/puzzles.engine.test.ts : le premier coup est le seul gagnant
// et les réponses de l'adversaire sont sa meilleure défense.
export const TACTICS: Tactic[] = [];
