import { expect, test } from '@playwright/test';
import { clickSquare } from './helpers';

const sheet = (page: import('@playwright/test').Page) => page.getByRole('list', { name: 'Feuille de partie' });

test('une partie interrompue se reprend après un rechargement', async ({ page }) => {
  await page.goto('/jouer?bot=leo&color=w');
  await clickSquare(page, 'e2');
  await clickSquare(page, 'e4');
  await expect(sheet(page).getByRole('button')).toHaveCount(2, { timeout: 20_000 });
  await page.goto('/jouer');
  const banner = page.getByRole('region', { name: 'Partie en cours' });
  await expect(banner).toContainText('Léo');
  await banner.getByRole('button', { name: 'Reprendre la partie' }).click();
  await expect(sheet(page).getByRole('button', { name: /^e4/ })).toBeVisible();
  await expect(sheet(page).getByRole('button')).toHaveCount(2);
});

test("l'abandon demande une confirmation", async ({ page }) => {
  await page.goto('/jouer?bot=leo&color=w');
  await clickSquare(page, 'e2');
  await clickSquare(page, 'e4');
  await expect(sheet(page).getByRole('button')).toHaveCount(2, { timeout: 20_000 });
  const tools = page.locator('button', { hasText: /^Abandonner$/ }).locator('visible=true');
  await tools.first().click();
  await expect(page.getByText('Tu as abandonné.')).toHaveCount(0);
  await page.locator('button', { hasText: /^Confirmer$/ }).locator('visible=true').first().click();
  await expect(page.getByText('Tu as abandonné.').locator('visible=true')).toHaveCount(1);
});

test('jouer depuis une position', async ({ page }) => {
  await page.goto('/jouer?fen=' + encodeURIComponent('7k/5Q2/8/8/8/8/6r1/7K b - - 0 1'));
  await expect(page.getByText('Partie depuis une position.')).toBeVisible();
  await page.getByRole('radio', { name: /Léo/ }).click();
  await page.locator('button', { hasText: /Commencer/ }).locator('visible=true').first().click();
  // Les Noirs sont au trait : le joueur a les Noirs, l'échiquier est retourné (h1 en haut à gauche).
  await expect(page.getByRole('grid')).toBeVisible();
  await clickSquare(page, 'g2', 'b');
  await clickSquare(page, 'g1', 'b');
  // Tg1+ : le roi blanc prend (pat) ou s'écarte ; dans tous les cas le coup est inscrit.
  await expect(sheet(page).getByRole('button', { name: /Tg1/ })).toBeVisible();
});
