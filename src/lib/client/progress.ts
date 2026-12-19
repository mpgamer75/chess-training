'use client';
// Progression dans les leçons et les exercices, gardée dans ce navigateur.
// (Le rôle Neon de production ne peut lire et écrire que la table des parties.)
import { useCallback, useEffect, useState } from 'react';

interface Progress {
  /** `solved` : indices des étapes réussies (questions, exercices, pratique), gardés d'une visite à l'autre. */
  lessons: Record<string, { step: number; total: number; done: boolean; at: string; solved?: number[] }>;
  puzzles: Record<string, { solved: boolean; tries: number; at: string }>;
  /** Classement d'exercices, façon chess.com (départ 800). */
  puzzleRating: number;
  streak: number;
  bestStreak: number;
}
const KEY = 'ee.progress.v2';
const EMPTY: Progress = { lessons: {}, puzzles: {}, puzzleRating: 800, streak: 0, bestStreak: 0 };

function read(): Progress {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return EMPTY;
  }
}
function write(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    window.dispatchEvent(new Event('ee-progress'));
  } catch {
    /* navigation privée : la progression ne sera pas gardée */
  }
}

/** Nouveau classement après un exercice (formule Elo, K = 24). */
export function nextRating(rating: number, puzzle: number, solved: boolean) {
  const expected = 1 / (1 + 10 ** ((puzzle - rating) / 400));
  return Math.round(Math.max(100, rating + 24 * ((solved ? 1 : 0) - expected)));
}

export function useProgress() {
  const [p, setP] = useState<Progress>(EMPTY);
  useEffect(() => {
    const sync = () => setP(read());
    sync();
    window.addEventListener('ee-progress', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('ee-progress', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  /** `solved` : toutes les questions et tous les exercices de la leçon sont réussis. Ouvrir la dernière étape ne suffit pas. */
  const lessonStep = useCallback((id: string, step: number, total: number, solved: boolean, solvedSteps: number[] = []) => {
    const cur = read();
    const prev = cur.lessons[id];
    const done = prev?.done || (step >= total && solved);
    const merged = [...new Set([...(prev?.solved ?? []), ...solvedSteps])].sort((a, b) => a - b);
    write({ ...cur, lessons: { ...cur.lessons, [id]: { step: Math.max(prev?.step ?? 0, step), total, done, at: new Date().toISOString(), solved: merged } } });
  }, []);
  const puzzleResult = useCallback((id: string, rating: number, solved: boolean) => {
    const cur = read();
    const prev = cur.puzzles[id];
    const first = !prev;
    const streak = solved ? cur.streak + 1 : 0;
    write({
      ...cur,
      puzzles: { ...cur.puzzles, [id]: { solved: prev?.solved || solved, tries: (prev?.tries ?? 0) + 1, at: new Date().toISOString() } },
      // Seule la première tentative compte pour le classement, comme sur chess.com.
      puzzleRating: first ? nextRating(cur.puzzleRating, rating, solved) : cur.puzzleRating,
      streak,
      bestStreak: Math.max(cur.bestStreak, streak),
    });
  }, []);
  return { progress: p, lessonStep, puzzleResult };
}
