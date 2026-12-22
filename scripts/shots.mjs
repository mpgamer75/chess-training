// Captures d'écran de vérification : node scripts/shots.mjs <url-path> [nom] [--dark] [--actions=js]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const [, , path = '/', name = 'shot', ...flags] = process.argv;
const dark = flags.includes('--dark');
const base = process.env.BASE ?? 'http://localhost:3100';
const out = process.env.OUT ?? '.impeccable/review';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
const errors = [];
for (const [label, vp] of [['wide', { width: 1920, height: 1080 }], ['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: label === 'mobile' ? 2 : 1, colorScheme: dark ? 'dark' : 'light', hasTouch: label === 'mobile', isMobile: label === 'mobile' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${label}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[${label}] ${e.message}`));
  await page.goto(base + path, { waitUntil: 'networkidle' });
  const act = flags.find((f) => f.startsWith('--click='));
  if (act) for (const sel of act.slice(8).split('|')) { await page.locator(sel).first().click(); await page.waitForTimeout(400); }
  await page.waitForTimeout(Number(process.env.WAIT ?? 600));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) errors.push(`[${label}] débordement horizontal`);
  await page.screenshot({ path: `${out}/${name}-${label}${dark ? '-dark' : ''}.png`, fullPage: process.env.FULL === '1' });
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'aucune erreur console');
