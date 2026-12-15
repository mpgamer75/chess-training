// Faits d'une partie vus du côté du joueur : résultat, précision, adversaire.
import type { GameSummary } from './client/store';

export type Outcome = 'win' | 'loss' | 'draw' | null;

export function outcome(g: Pick<GameSummary, 'result' | 'player_color'>): Outcome {
  if (!g.player_color || g.result === '*') return null;
  if (g.result === '1/2-1/2') return 'draw';
  const whiteWon = g.result === '1-0';
  return whiteWon === (g.player_color === 'w') ? 'win' : 'loss';
}

export const myAccuracy = (g: Pick<GameSummary, 'acc_w' | 'acc_b' | 'player_color'>) => (g.player_color === 'b' ? g.acc_b : g.player_color === 'w' ? g.acc_w : null);
export const opponent = (g: Pick<GameSummary, 'white' | 'black' | 'player_color'>) => (g.player_color === 'b' ? g.white : g.black);
/** Elo du bot affronté (champ level « Bot 1200 »), sinon null. */
export const botElo = (g: Pick<GameSummary, 'level'>) => {
  const m = g.level?.match(/^Bot (\d+)$/);
  return m ? +m[1] : null;
};
export const OUTCOME_LABEL: Record<Exclude<Outcome, null>, string> = { win: 'Victoire', loss: 'Défaite', draw: 'Nulle' };
export const OUTCOME_SCORE: Record<Exclude<Outcome, null>, string> = { win: '1', loss: '0', draw: '½' };

export function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}
