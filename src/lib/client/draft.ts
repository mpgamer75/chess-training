'use client';
// Partie analysée sans être enregistrée (mode « Précision ») : gardée dans l'onglet, analyse comprise.
import type { Analysis } from '@/lib/review';
import type { GameRecord, NewGame } from './store';

const KEY = 'ee.draft.v1';

export function readDraft(): GameRecord | null {
  try {
    const g = JSON.parse(sessionStorage.getItem(KEY) || 'null') as GameRecord | null;
    return g && Array.isArray(g.moves) && g.moves.length && typeof g.start_fen === 'string' ? g : null;
  } catch {
    return null;
  }
}

/** Lève une erreur si le navigateur refuse : sans brouillon, la page suivante n'aurait rien à montrer. */
export function writeDraft(g: NewGame): void {
  const rec: GameRecord = {
    ...g, id: 'brouillon', created_at: new Date().toISOString(), ply_count: g.moves.length, analysis: g.analysis ?? null, analyzed: !!g.analysis,
    acc_w: g.analysis?.acc.w ?? null, acc_b: g.analysis?.acc.b ?? null, depth: g.analysis?.depth ?? null,
  };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(rec));
  } catch {
    throw new Error('Le navigateur refuse de garder la partie. Autorise le stockage pour ce site, puis réessaie.');
  }
}

export function saveDraftAnalysis(a: Analysis): void {
  const g = readDraft();
  if (g) writeDraft({ ...g, analysis: a });
}

export function clearDraft(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* rien */
  }
}
