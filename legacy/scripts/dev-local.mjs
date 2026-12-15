// Serveur local qui imite Vercel : fichiers de public/ + fonctions de api/, avec Postgres en mémoire (PGlite).
// Usage : npm run dev:local   puis http://localhost:3000   (aucun compte Neon nécessaire)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { setQuery } from '../lib/db.js';

if (!process.env.DATABASE_URL) { const pg = new PGlite(); setQuery(async (t, p) => (await pg.query(t, p)).rows); console.log('Base : PGlite en mémoire'); }
const routes = { '/api/health': await import('../api/health.js'), '/api/games': await import('../api/games.js'), '/api/game': await import('../api/game.js') };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.wasm': 'application/wasm', '.txt': 'text/plain', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const root = new URL('../public/', import.meta.url).pathname;
const port = +process.env.PORT || 3000;
// Applique les en-têtes de vercel.json, pour tester la CSP en local comme en production.
const vj = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const rules = (vj.headers || []).map(h => ({ re: new RegExp('^' + h.source.replace(/\(\.\*\)/g, '(.*)') + '$'), headers: h.headers }));
const extra = p => Object.fromEntries(rules.filter(r => r.re.test(p)).flatMap(r => r.headers.map(h => [h.key, h.value])));

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  const mod = routes[url.pathname];
  if (mod) {
    const fn = mod[req.method];
    if (!fn) { res.writeHead(405).end(); return; }
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await fn(new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }));
    res.writeHead(r.status, { ...extra(url.pathname), ...Object.fromEntries(r.headers) }); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  const file = normalize(join(root, url.pathname === '/' ? 'index.html' : url.pathname));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try { const b = await readFile(file); res.writeHead(200, { ...extra(url.pathname), 'content-type': TYPES[extname(file)] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404).end('Introuvable'); }
}).listen(port, () => console.log(`http://localhost:${port}`));
