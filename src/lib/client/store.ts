'use client';
// Stockage des parties. Deux adaptateurs derrière la même interface :
// Neon (via /api) quand la base répond, sinon le localStorage de ce navigateur (60 parties).
import type { Analysis } from '@/lib/review';

export interface GameSummary {
  id: string;
  created_at: string;
  source: 'jouer' | 'import';
  white: string;
  black: string;
  player_color: 'w' | 'b' | null;
  level: string | null;
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  termination: string | null;
  opening: string | null;
  ply_count: number;
  acc_w: number | null;
  acc_b: number | null;
  depth: number | null;
  analyzed: boolean;
  counts?: Analysis['counts'] | null;
}

export interface GameRecord extends GameSummary {
  start_fen: string;
  pgn: string;
  moves: { san: string; uci: string }[];
  analysis: Analysis | null;
}

export type NewGame = Omit<GameRecord, 'id' | 'created_at' | 'ply_count' | 'acc_w' | 'acc_b' | 'depth' | 'analyzed' | 'analysis' | 'counts'> & { analysis?: Analysis | null };

export interface GameStore {
  kind: 'neon' | 'local';
  list(): Promise<GameSummary[]>;
  get(id: string): Promise<GameRecord | null>;
  create(g: NewGame): Promise<string>;
  saveAnalysis(id: string, a: Analysis): Promise<void>;
  remove(id: string): Promise<void>;
}

export class StoreError extends Error {}

/* ---------- Code d'accès ---------- */
const CODE_KEY = 'ee.accessCode';
let codeProvider: ((retry: boolean) => Promise<string | null>) | null = null;
/** Branché par la fenêtre de saisie du code. */
export function setCodeProvider(fn: typeof codeProvider) {
  codeProvider = fn;
}
const readCode = () => {
  try {
    return localStorage.getItem(CODE_KEY) || '';
  } catch {
    return '';
  }
};

/* ---------- Adaptateur Neon ---------- */
class ApiStore implements GameStore {
  kind = 'neon' as const;
  private async call<T>(path: string, init: RequestInit = {}, retried = false): Promise<T> {
    const r = await fetch(path, { ...init, headers: { 'content-type': 'application/json', 'x-access-code': readCode(), ...(init.headers ?? {}) } });
    if (r.status === 401) {
      const code = codeProvider ? await codeProvider(retried) : null;
      if (!code) throw new StoreError("Code d'accès requis pour lire et enregistrer tes parties.");
      try {
        localStorage.setItem(CODE_KEY, code);
      } catch {
        /* rien */
      }
      return this.call<T>(path, init, true);
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new StoreError(j.error || `Erreur ${r.status}`);
    return j as T;
  }
  async list() {
    return (await this.call<{ games: GameSummary[] }>('/api/games?limit=200')).games;
  }
  async get(id: string) {
    try {
      return (await this.call<{ game: GameRecord }>(`/api/games/${id}`)).game;
    } catch (e) {
      if (e instanceof StoreError && /introuvable/.test(e.message)) return null;
      throw e;
    }
  }
  async create(g: NewGame) {
    return (await this.call<{ id: string }>('/api/games', { method: 'POST', body: JSON.stringify({ ...g, acc_w: g.analysis?.acc.w, acc_b: g.analysis?.acc.b, depth: g.analysis?.depth }) })).id;
  }
  async saveAnalysis(id: string, a: Analysis) {
    await this.call(`/api/games/${id}`, { method: 'PUT', body: JSON.stringify({ analysis: a, acc_w: a.acc.w, acc_b: a.acc.b, depth: a.depth }) });
  }
  async remove(id: string) {
    await this.call(`/api/games/${id}`, { method: 'DELETE' });
  }
}

/* ---------- Adaptateur navigateur ---------- */
const LOCAL_KEY = 'ee.games.v2';
const LOCAL_MAX = 60;
class LocalStore implements GameStore {
  kind = 'local' as const;
  private all(): GameRecord[] {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    } catch {
      return [];
    }
  }
  private write(list: GameRecord[]) {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(0, LOCAL_MAX)));
    } catch {
      throw new StoreError('Le navigateur refuse de garder plus de parties. Supprime quelques parties anciennes.');
    }
  }
  async list() {
    return this.all().map((g) => {
      const { moves: _m, pgn: _p, analysis, start_fen: _s, ...rest } = g;
      return { ...rest, counts: analysis?.counts ?? null };
    });
  }
  async get(id: string) {
    return this.all().find((g) => g.id === id) ?? null;
  }
  async create(g: NewGame) {
    const id = crypto.randomUUID();
    const a = g.analysis ?? null;
    const rec: GameRecord = {
      ...g, id, created_at: new Date().toISOString(), ply_count: g.moves.length, analysis: a, analyzed: !!a,
      acc_w: a?.acc.w ?? null, acc_b: a?.acc.b ?? null, depth: a?.depth ?? null,
    };
    this.write([rec, ...this.all()]);
    return id;
  }
  async saveAnalysis(id: string, a: Analysis) {
    this.write(this.all().map((g) => (g.id === id ? { ...g, analysis: a, analyzed: true, acc_w: a.acc.w, acc_b: a.acc.b, depth: a.depth } : g)));
  }
  async remove(id: string) {
    this.write(this.all().filter((g) => g.id !== id));
  }
}

let storePromise: Promise<GameStore> | null = null;
/** Choisit l'adaptateur une fois par session. */
export function getStore(): Promise<GameStore> {
  storePromise ??= fetch('/api/health')
    .then((r) => r.json())
    .then((h: { db?: boolean }) => (h.db ? new ApiStore() : new LocalStore()))
    .catch(() => new LocalStore() as GameStore);
  return storePromise;
}
