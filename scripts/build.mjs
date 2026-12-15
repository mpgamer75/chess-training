// Assemble public/index.html à partir de src/ (une seule page autonome, sans framework).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = new URL('..', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
let chess = readFileSync(require.resolve('chess.js/chess.js'), 'utf8')
  .replace("if (typeof exports !== 'undefined') exports.Chess = Chess", '')
  .replace("if (typeof define !== 'undefined')\n  define(function() {\n    return Chess\n  })", '');
const html = read('src/shell.html')
  .replace('/*CHESSJS*/', () => chess)
  .replace('/*DATA*/', () => read('src/data.js'))
  .replace('/*APP*/', () => read('src/app.js'));
writeFileSync(new URL('public/index.html', root), html);
console.log('public/index.html', (html.length / 1024).toFixed(0), 'Ko');
