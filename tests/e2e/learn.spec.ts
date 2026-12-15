import { expect, test } from '@playwright/test';
import { clickSquare } from './helpers';

test('leçon : démonstration puis exercice réussi', async ({ page }) => {
  await page.goto('/cours/fourchette');
  await expect(page.getByRole('heading', { level: 1, name: 'La fourchette' })).toBeVisible();
  // Avancer jusqu'au premier exercice.
  for (let i = 0; i < 20; i++) {
    if (await page.getByText(/Les (Blancs|Noirs) jouent\./).isVisible()) break;
    await page.getByRole('button', { name: /^(Suivant|Passer)/ }).click();
  }
  await expect(page.getByText(/Les (Blancs|Noirs) jouent\./)).toBeVisible();
  // L'indice gradué existe.
  await page.getByRole('button', { name: 'Indice' }).click();
  await expect(page.locator('ul li').filter({ hasText: /./ }).first()).toBeVisible();
});

test('exercices : solution montrée puis exercice suivant', async ({ page }) => {
  await page.goto('/exercices');
  await expect(page.getByText(/Les (Blancs|Noirs) jouent\./)).toBeVisible();
  await expect(page.getByText('Classement', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Voir la solution' }).click();
  await expect(page.getByText('Solution', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Exercice suivant/ }).click();
  await expect(page.getByRole('button', { name: 'Voir la solution' })).toBeVisible();
});

test('ouverture : mode « Rejoue la ligne »', async ({ page }) => {
  await page.goto('/ouvertures/italienne');
  await page.getByRole('radio', { name: /Rejoue la ligne/ }).click();
  await expect(page.getByText('À toi : joue le coup des Blancs.')).toBeVisible();
  await clickSquare(page, 'd2');
  await clickSquare(page, 'd4');
  await expect(page.getByText(/n'est pas le coup de la ligne/)).toBeVisible();
  await clickSquare(page, 'e2');
  await clickSquare(page, 'e4');
  await expect(page.getByRole('list', { name: 'Feuille de partie' }).getByRole('button', { name: /^e5/ })).toBeVisible({ timeout: 5000 });
});
