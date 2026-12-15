// Vérifie que chaque ligne d'ouverture, partie, exercice et mat construit est légale et finit bien.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { Chess } = createRequire(import.meta.url)('chess.js');
const src = readFileSync(new URL('../src/data.js', import.meta.url), 'utf8').replace(/^const /gm, 'var ');
const D = new Function(src + ';return {OPENINGS,GAMES,MATES,LESSONS,CONSTRUCTS}')();
const byId = (a, id) => a.find(x => x.id === id);
let bad = 0; const fail = (...m) => { bad++; console.log('ÉCHEC', ...m); };
function resolve(f) {
  const c = new Chess(); let m;
  if (f === 'start') return c.fen();
  if ((m = f.match(/^GAME:(\w+):(\d+)/))) { byId(D.GAMES, m[1]).moves.split(' ').slice(0, +m[2]).forEach(x => c.move(x)); return c.fen(); }
  if ((m = f.match(/^OPEN:(\w+):(\d+)/))) { byId(D.OPENINGS, m[1]).moves.split(' ').slice(0, +m[2]).forEach(x => c.move(x)); return c.fen(); }
  if ((m = f.match(/^OPEN0:(.*)/))) { m[1].split(' ').forEach(x => c.move(x)); return c.fen(); }
  return f;
}
function line(fen, mv, label, mate) {
  const c = new Chess(resolve(fen));
  for (const x of mv) if (!c.move(x, { sloppy: true })) return fail('coup illégal', label, x);
  if (mate && !c.in_checkmate()) fail('pas mat', label);
}
D.OPENINGS.forEach(o => line('start', o.moves.split(' '), o.id, o.moves.endsWith('#')));
D.GAMES.forEach(g => line('start', g.moves.split(' '), g.id, g.moves.endsWith('#')));
D.MATES.forEach(m => line(m.fen, m.sol, m.id, !m.seq));
D.LESSONS.forEach(l => { if (l.demo.steps.length) line(l.demo.fen, l.demo.steps.map(s => s[0]), l.id); if (l.quiz) line(l.quiz.fen, l.quiz.sol, l.id + ' exo'); });
D.CONSTRUCTS.forEach(k => { const pre = k.game ? byId(D.GAMES, k.game).moves.split(' ').slice(0, k.cut) : k.pre.split(' '); line('start', [...pre, ...k.sol], k.id, true); });
if (bad) { console.log(bad, 'erreur(s)'); process.exit(1); }
console.log('Données : toutes les lignes sont légales,', D.CONSTRUCTS.length, 'mats construits vérifiés');
