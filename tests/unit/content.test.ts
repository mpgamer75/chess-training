// Vérifie que tout le contenu d'échecs est légal : ouvertures, parties, mats, leçons.
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { OPENINGS } from '@/content/openings';
import { GAMES } from '@/content/games';
import { MATES } from '@/content/mates';
import { CONSTRUCTS } from '@/content/constructs';
import { LESSONS } from '@/content/lessons';
import { resolveFen, START_FEN, tryMove } from '@/lib/chess';
import { EXERCISES } from '@/content/exercises';
import { GUIDES } from '@/content/guides';

function line(fen: string, sans: string[], label: string, mustMate: boolean) {
  const c = new Chess(resolveFen(fen));
  for (const s of sans) {
    expect(tryMove(c, s), `${label} : coup illégal ${s} dans ${c.fen()}`).not.toBeNull();
  }
  if (mustMate) expect(c.isCheckmate(), `${label} : la ligne devrait finir par un mat`).toBe(true);
  return c;
}

const SQ = /^[a-h][1-8]$/;

describe('ouvertures, parties, mats', () => {
  it.each(OPENINGS.map((o) => [o.id, o] as const))('ouverture %s', (_, o) => {
    line('start', o.moves.split(' '), o.id, o.moves.endsWith('#'));
  });
  it.each(GAMES.map((g) => [g.id, g] as const))('partie %s', (_, g) => {
    line('start', g.moves.split(' '), g.id, g.moves.endsWith('#'));
  });
  it.each(MATES.map((m) => [m.id, m] as const))('motif %s', (_, m) => {
    line(m.fen, m.sol, m.id, !m.seq);
  });
  it.each(CONSTRUCTS.map((k) => [k.id, k] as const))('mat construit %s', (_, k) => {
    const pre = k.game ? GAMES.find((g) => g.id === k.game)!.moves.split(' ').slice(0, k.cut) : k.pre!.split(' ');
    line('start', [...pre, ...k.sol], k.id, true);
  });
});

describe('guides des systèmes', () => {
  it('identifiants uniques et ligne d\'ouverture existante', () => {
    expect(new Set(GUIDES.map((g) => g.id)).size).toBe(GUIDES.length);
    for (const g of GUIDES) if (g.opening) expect(OPENINGS.some((o) => o.id === g.opening), g.id).toBe(true);
  });
  for (const g of GUIDES) {
    it.each(g.chapters.map((c) => [c.id, c] as const))(`${g.id} : %s`, (_, c) => {
      const moves = c.moves.split(' ');
      line('start', [...(c.pre?.split(' ') ?? []), ...moves], `${g.id}/${c.id}`, c.moves.endsWith('#'));
      for (const k of Object.keys(c.notes)) expect(Number(k), `${g.id}/${c.id} note ${k}`).toBeLessThan(moves.length);
      for (const a of c.arrows ?? []) expect(SQ.test(a[0]) && SQ.test(a[1])).toBe(true);
      expect(c.intro.length).toBeGreaterThan(0);
    });
  }
});

describe('leçons', () => {
  it('identifiants uniques', () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  for (const l of LESSONS) {
    describe(l.id, () => {
      it('a un résumé et au moins une étape pratique', () => {
        expect(l.summary.length).toBeGreaterThan(10);
        expect(l.steps.some((s) => s.kind === 'puzzle' || s.kind === 'practice' || s.kind === 'quiz')).toBe(true);
      });
      l.steps.forEach((s, i) => {
        it(`étape ${i + 1} (${s.kind}) est légale`, () => {
          const label = `${l.id}[${i}]`;
          const arrows = 'arrows' in s ? (s.arrows ?? []) : [];
          for (const a of arrows) expect(SQ.test(a[0]) && SQ.test(a[1]), `${label} flèche ${a}`).toBe(true);
          if (s.kind === 'text' && s.fen) new Chess(resolveFen(s.fen));
          if (s.kind === 'demo') {
            const c = new Chess(resolveFen(s.fen));
            for (const m of s.moves) {
              expect(tryMove(c, m.san), `${label} : coup illégal ${m.san} dans ${c.fen()}`).not.toBeNull();
              for (const a of m.arrows ?? []) expect(SQ.test(a[0]) && SQ.test(a[1])).toBe(true);
            }
          }
          if (s.kind === 'quiz') {
            expect(s.options.filter((o) => o.correct).length, `${label} : une seule bonne réponse`).toBe(1);
            if (s.fen) new Chess(resolveFen(s.fen));
          }
          if (s.kind === 'puzzle') {
            expect(s.hints.length).toBeGreaterThan(0);
            line(s.fen, s.solution, label, s.solution[s.solution.length - 1].endsWith('#'));
            for (const alt of s.accept ?? []) expect(tryMove(new Chess(resolveFen(s.fen)), alt), `${label} : alternative ${alt}`).not.toBeNull();
          }
          if (s.kind === 'practice') {
            const c = new Chess(resolveFen(s.fen));
            expect(c.isGameOver()).toBe(false);
          }
        });
      });
    });
  }
});

describe('exercices', () => {
  it.each(EXERCISES.map((x) => [x.id, x] as const))('%s', (_, x) => {
    line(x.fen, x.solution, x.id, x.solution[x.solution.length - 1].endsWith('#'));
  });
});

describe('écriture', () => {
  it("aucun tiret cadratin ou demi-cadratin dans les textes", () => {
    const all = JSON.stringify({ OPENINGS, GAMES, MATES, CONSTRUCTS, LESSONS, EXERCISES, GUIDES });
    expect(all.match(/[—–]/g)).toBeNull();
  });
  it('la position de départ est la position initiale', () => {
    expect(resolveFen('start')).toBe(START_FEN);
  });
});
