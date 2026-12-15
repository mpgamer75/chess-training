// Copie Stockfish (lite, single-thread, NNUE) dans public/engine : le Worker doit être servi par la même origine.
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
let dir;
try { dir = dirname(require.resolve('stockfish/package.json')); } catch { console.log('stockfish absent, copie ignorée'); process.exit(0); }
const out = new URL('../public/engine/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const f of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) {
  const src = join(dir, 'bin', f);
  if (!existsSync(src)) { console.error('Fichier manquant :', src); process.exit(1); }
  copyFileSync(src, new URL(f, out));
}
copyFileSync(join(dir, 'Copying.txt'), new URL('COPYING.txt', out));
console.log('Stockfish 19 copié dans public/engine');
