import { expect, test } from '@playwright/test';
import { clickSquare } from './helpers';

const FEN = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3';
const A = '[White "Henri"]\n[Black "Rival"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0';
const B = '[White "Autre"]\n[Black "Henri"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1';

test('FEN suivie de coups : précision affichée sans enregistrement, puis partie gardée', async ({ page }) => {
  await page.goto('/analyse/precision');
  const area = page.getByRole('textbox', { name: /PGN ou FEN/ });
  await area.fill(FEN);
  await page.getByRole('button', { name: 'Calculer la précision' }).click();
  await expect(page.getByText('Cette FEN décrit une seule position.')).toBeVisible();
  await area.fill(`${FEN}\n3... Nd4 4. Qxf7#`);
  await page.getByRole('button', { name: 'Calculer la précision' }).click();
  await expect(page.getByText('perf. estimée').first()).toBeVisible({ timeout: 90_000 });
  await expect(page.getByRole('heading', { name: 'Partie non enregistrée' })).toBeVisible();
  await expect(page.getByRole('button', { name: /3… Cd4/ })).toBeVisible();
  // Un rechargement garde l'analyse.
  await page.reload();
  await expect(page.getByText('perf. estimée').first()).toBeVisible({ timeout: 5000 });
  await page.getByRole('radio', { name: 'Noirs' }).click();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await page.waitForURL(/\/revue\/[0-9a-f-]{36}/);
  await expect(page.getByText('perf. estimée').first()).toBeVisible();
  await page.goto('/revue');
  await expect(page.getByText('1 partie', { exact: true })).toBeVisible();
});

test('depuis l\'analyse libre : les coups joués reçoivent une précision', async ({ page }) => {
  await page.goto('/analyse');
  await clickSquare(page, 'e2');
  await clickSquare(page, 'e4');
  await clickSquare(page, 'e7');
  await clickSquare(page, 'e5');
  await page.getByRole('button', { name: 'Calculer la précision' }).click();
  await page.waitForURL('**/analyse/precision');
  await expect(page.getByText('perf. estimée').first()).toBeVisible({ timeout: 90_000 });
});

test('plusieurs parties importées : précision calculée pour toutes', async ({ page }) => {
  await page.goto('/revue');
  await page.getByRole('button', { name: 'Importer un PGN ou une FEN' }).click();
  await page.locator('main input[type=file]').setInputFiles({ name: 'parties.pgn', mimeType: 'text/plain', buffer: Buffer.from(`${A}\n\n${B}\n`) });
  await expect(page.getByRole('textbox', { name: /PGN ou FEN/ })).toHaveValue(/Autre/);
  await page.getByRole('button', { name: /Importer et analyser/ }).click();
  await expect(page.getByText('2 parties importées.')).toBeVisible();
  await page.getByRole('button', { name: 'Calculer la précision' }).click();
  await expect(page.getByText('2 parties analysées.')).toBeVisible({ timeout: 100_000 });
  await expect(page.getByText('non analysée')).toHaveCount(0);
  await expect(page.getByText('contre Rival')).toBeVisible();
  await expect(page.getByText('contre Autre')).toBeVisible();
});
