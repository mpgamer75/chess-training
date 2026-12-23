'use client';
// Analyse complète d'une partie dans le navigateur : même calcul pour la revue, le mode Précision et le calcul groupé.
import { analyzeGame, type Analysis, type AnalyzeProgress } from '@/lib/review';
import { getAnalysisEngine, ENGINE_NAME } from '@/lib/engine/browser';
import { loadBook } from '@/lib/openingBook';

export async function runReview(g: { start_fen: string; moves: { san: string }[] }, depth: number, onProgress: (p: AnalyzeProgress) => void, signal: AbortSignal): Promise<Analysis> {
  const sans = g.moves.map((m) => m.san);
  const knownPlies = await loadBook().then((b) => b.plies(sans, g.start_fen)).catch(() => 0);
  return analyzeGame(getAnalysisEngine(), { startFen: g.start_fen, sans, knownPlies }, depth, ENGINE_NAME, onProgress, signal);
}

export const progressText = (p: AnalyzeProgress) =>
  p.phase === 'scan' ? `Analyse des positions : ${p.done} sur ${p.total}` : `Vérification des moments critiques : ${p.done} sur ${p.total}`;
