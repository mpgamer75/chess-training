// Démarre une partie, joue des coups par clic, capture. node scripts/play-shot.mjs e2e4,g1f3
import { chromium } from '@playwright/test';
const moves = (process.argv[2] ?? 'e2e4').split(',');
const base = process.env.BASE ?? 'http://localhost:3100';
const browser = await chromium.launch();
const errors = [];
for (const [label, vp] of [['wide', { width: 1920, height: 1080 }], ['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: label === 'mobile' ? 2 : 1, hasTouch: label === 'mobile', colorScheme: process.env.DARK ? 'dark' : 'light' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${label}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[${label}] ${e.message}`));
  await page.goto(base + '/jouer', { waitUntil: 'networkidle' });
  await page.locator('button:visible', { hasText: 'Commencer' }).first().click();
  const board = page.getByRole('grid');
  await board.waitFor();
  const click = async (sq) => {
    const b = await board.boundingBox();
    const f = 'abcdefgh'.indexOf(sq[0]); const r = +sq[1];
    await page.mouse.click(b.x + (f + 0.5) * b.width / 8, b.y + (8 - r + 0.5) * b.height / 8);
  };
  for (const m of moves) {
    await click(m.slice(0, 2)); await page.waitForTimeout(150); await click(m.slice(2, 4));
    await page.waitForTimeout(Number(process.env.WAIT ?? 3500));
  }
  await page.screenshot({ path: `.impeccable/review/play-${label}${process.env.DARK ? '-dark' : ''}.png` });
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'aucune erreur console');
