// Statistiques calculées à partir des parties enregistrées (fonctions pures, testées).
import type { GameSummary } from './client/store';
import type { Grade } from './review';
import { splitName } from './openingBook';
import { botElo, myAccuracy, outcome } from './gameFacts';

export interface BotRow {
  elo: number;
  name: string;
  games: number;
  win: number;
  draw: number;
  loss: number;
  /** Score en pourcentage (victoire 1, nulle ½). */
  score: number;
  /** Résultats du plus ancien au plus récent : 1, ½, 0. */
  history: ('1' | '½' | '0')[];
  acc: number | null;
}

export function botTable(games: GameSummary[]): BotRow[] {
  const map = new Map<number, BotRow & { accs: number[] }>();
  for (const g of [...games].reverse()) {
    const elo = botElo(g);
    const o = outcome(g);
    if (elo == null || !o) continue;
    const name = (g.player_color === 'w' ? g.black : g.white).replace(/\s*\(\d+\)$/, '');
    const r = map.get(elo) ?? { elo, name, games: 0, win: 0, draw: 0, loss: 0, score: 0, history: [], acc: null, accs: [] };
    r.games++;
    r[o]++;
    r.history.push(o === 'win' ? '1' : o === 'draw' ? '½' : '0');
    const a = myAccuracy(g);
    if (a != null) r.accs.push(a);
    map.set(elo, r);
  }
  return [...map.values()]
    .map(({ accs, ...r }) => ({ ...r, score: Math.round(((r.win + r.draw / 2) / r.games) * 100), acc: accs.length ? Math.round((accs.reduce((a, b) => a + b, 0) / accs.length) * 10) / 10 : null }))
    .sort((a, b) => a.elo - b.elo);
}

export interface Summary {
  games: number;
  win: number;
  draw: number;
  loss: number;
  scorePct: number | null;
  analyzed: number;
  /** Précision moyenne sur les 20 dernières parties analysées. */
  recentAcc: number | null;
  /** Elo estimé d'après les résultats contre les bots (voir playerRating), au moins 3 parties. */
  level: number | null;
}

/**
 * Elo estimé : la force qui rend les résultats des 30 dernières parties contre des bots les plus vraisemblables.
 * Une nulle fictive contre la moyenne des adversaires évite un Elo infini quand tout est gagné ou perdu.
 * C'est un repère : l'Elo des bots est lui-même approximatif sous 1320.
 */
export function playerRating(games: GameSummary[]): number | null {
  const res = games.flatMap((g) => {
    const elo = botElo(g);
    const o = outcome(g);
    return elo == null || !o ? [] : [{ elo, pts: o === 'win' ? 1 : o === 'draw' ? 0.5 : 0 }];
  }).slice(0, 30);
  if (res.length < 3) return null;
  const mean = res.reduce((a, r) => a + r.elo, 0) / res.length;
  const all = [...res, { elo: mean, pts: 0.5 }];
  const score = all.reduce((a, r) => a + r.pts, 0);
  let lo = 100, hi = 3600;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const expected = all.reduce((a, r) => a + 1 / (1 + 10 ** ((r.elo - mid) / 400)), 0);
    if (expected < score) lo = mid;
    else hi = mid;
  }
  return Math.round(Math.max(100, Math.min(3300, lo)) / 10) * 10;
}

export function summary(games: GameSummary[]): Summary {
  let win = 0, draw = 0, loss = 0;
  for (const g of games) {
    const o = outcome(g);
    if (o === 'win') win++;
    else if (o === 'draw') draw++;
    else if (o === 'loss') loss++;
  }
  const decided = win + draw + loss;
  const accs = games.map(myAccuracy).filter((a): a is number => a != null).slice(0, 20);
  return {
    games: games.length,
    win, draw, loss,
    scorePct: decided ? Math.round(((win + draw / 2) / decided) * 100) : null,
    analyzed: games.filter((g) => g.analyzed).length,
    recentAcc: accs.length ? Math.round((accs.reduce((a, b) => a + b, 0) / accs.length) * 10) / 10 : null,
    level: playerRating(games),
  };
}

/** Précision par partie analysée, de la plus ancienne à la plus récente. */
export function accuracySeries(games: GameSummary[]) {
  return [...games]
    .reverse()
    .map((g) => ({ id: g.id, date: g.created_at, acc: myAccuracy(g), outcome: outcome(g), opp: g.player_color === 'w' ? g.black : g.white }))
    .filter((p): p is typeof p & { acc: number } => p.acc != null);
}

/** Total des notes de MES coups sur les parties analysées. */
export function myGrades(games: GameSummary[]) {
  const total: Partial<Record<Grade, number>> = {};
  let n = 0;
  for (const g of games) {
    if (!g.counts || !g.player_color) continue;
    n++;
    for (const [k, v] of Object.entries(g.counts[g.player_color] ?? {})) total[k as Grade] = (total[k as Grade] ?? 0) + (v ?? 0);
  }
  return { total, games: n };
}

export interface OpeningRow { name: string; games: number; score: number; acc: number | null }
export function openingTable(games: GameSummary[]): OpeningRow[] {
  const map = new Map<string, { games: number; pts: number; accs: number[] }>();
  for (const g of games) {
    const o = outcome(g);
    if (!g.opening || !o) continue;
    // Regroupées par famille : « Défense sicilienne : variante Najdorf » compte avec toutes les siciliennes.
    const name = splitName(g.opening).family;
    const r = map.get(name) ?? { games: 0, pts: 0, accs: [] };
    r.games++;
    r.pts += o === 'win' ? 1 : o === 'draw' ? 0.5 : 0;
    const a = myAccuracy(g);
    if (a != null) r.accs.push(a);
    map.set(name, r);
  }
  return [...map.entries()]
    .map(([name, r]) => ({ name, games: r.games, score: Math.round((r.pts / r.games) * 100), acc: r.accs.length ? Math.round((r.accs.reduce((a, b) => a + b, 0) / r.accs.length) * 10) / 10 : null }))
    .sort((a, b) => b.games - a.games || a.score - b.score);
}
