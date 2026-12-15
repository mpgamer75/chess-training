// Assemble public/index.html à partir de src/ (une seule page autonome, sans framework).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { transformSync } from 'esbuild';
const min = code => transformSync(code, { minify: true, target: 'es2020', charset: 'utf8', legalComments: 'none' }).code;
const require = createRequire(import.meta.url);
const root = new URL('..', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
let chess = readFileSync(require.resolve('chess.js/chess.js'), 'utf8')
  .replace("if (typeof exports !== 'undefined') exports.Chess = Chess", '')
  .replace("if (typeof define !== 'undefined')\n  define(function() {\n    return Chess\n  })", '');
const html = read('src/shell.html')
  .replace('/*CHESSJS*/', () => min(chess))
  .replace('/*DATA*/', () => min(read('src/data.js')))
  .replace('/*APP*/', () => min(read('src/app.js')));
// CSP par empreintes : seuls les scripts intégrés à cette page peuvent s'exécuter.
const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
const csp = `script-src 'self' 'wasm-unsafe-eval' ${hashes.join(' ')}; object-src 'none'; base-uri 'none'`;
const out = html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);
writeFileSync(new URL('public/index.html', root), out);
console.log('public/index.html', (out.length / 1024).toFixed(0), 'Ko,', hashes.length, 'scripts signés');
