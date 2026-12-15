// Génère les icônes PNG et ICO à partir de la marque (damier 2 × 2 à l'encre).
import { chromium } from '@playwright/test';
const mark = (rounded, pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${rounded ? 12 : 0}" fill="#2340b0"/><g transform="translate(${pad} ${pad})"><rect width="${(64 - 2 * pad) / 2}" height="${(64 - 2 * pad) / 2}" fill="#f4f6fe"/><rect x="${(64 - 2 * pad) / 2}" width="${(64 - 2 * pad) / 2}" height="${(64 - 2 * pad) / 2}" fill="#f4f6fe" opacity=".28"/><rect y="${(64 - 2 * pad) / 2}" width="${(64 - 2 * pad) / 2}" height="${(64 - 2 * pad) / 2}" fill="#f4f6fe" opacity=".28"/><rect x="${(64 - 2 * pad) / 2}" y="${(64 - 2 * pad) / 2}" width="${(64 - 2 * pad) / 2}" height="${(64 - 2 * pad) / 2}" fill="#f4f6fe"/></g></svg>`;
const b = await chromium.launch();
const p = await b.newPage();
for (const [file, size, rounded, pad] of [['public/apple-touch-icon.png', 180, false, 16], ['public/icon-192.png', 192, false, 18], ['public/icon-512.png', 512, false, 18], ['scripts/.favicon-64.png', 64, true, 14]]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<style>html,body{margin:0;background:transparent}</style>${mark(rounded, pad).replace('<svg ', `<svg width="${size}" height="${size}" `)}`);
  await p.screenshot({ path: file, omitBackground: true });
}
await b.close();
console.log('icônes générées');
