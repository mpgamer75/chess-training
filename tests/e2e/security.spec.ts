import { expect, test } from '@playwright/test';

test('CSP à nonce et en-têtes de sécurité', async ({ request }) => {
  const r = await request.get('/');
  const h = r.headers();
  expect(h['content-security-policy']).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic' 'wasm-unsafe-eval'/);
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['x-powered-by']).toBeUndefined();
});

test('le moteur est servi par la même origine', async ({ request }) => {
  const r = await request.get('/engine/stockfish-19-lite-single.wasm');
  expect(r.status()).toBe(200);
});

test('API : santé', async ({ request }) => {
  const r = await request.get('/api/health');
  expect(r.status()).toBe(200);
  expect(await r.json()).toHaveProperty('db');
});
