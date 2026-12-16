import { expect, test } from '@playwright/test';
import { clickSquare, dragMove, rightDrag } from './helpers';

const sheet = (page: import('@playwright/test').Page) => page.getByRole('list', { name: 'Feuille de partie' });

test.describe('partie contre un bot', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/jouer?bot=leo&color=w');
    await expect(page.getByRole('grid')).toBeVisible();
  });

  test('clic-clic et glisser jouent des coups, le bot répond, le coach note', async ({ page }) => {
    await clickSquare(page, 'e2');
    await clickSquare(page, 'e4');
    await expect(sheet(page).getByRole('button', { name: /^e4/ })).toBeVisible();
    // Le bot répond : deux coups sur la feuille.
    await expect(sheet(page).getByRole('button')).toHaveCount(2, { timeout: 20_000 });
    await dragMove(page, 'g1', 'f3');
    await expect(sheet(page).getByRole('button', { name: /^Cf3/ })).toBeVisible();
    // Le coach affiche une note pour un coup joué.
    await expect(page.getByRole('region', { name: 'Note du coach' })).toContainText(/meilleur coup|excellent|bon|théorie|imprécision|erreur|gaffe|occasion manquée/i, { timeout: 20_000 });
  });

  test('un coup illégal est refusé', async ({ page }) => {
    await clickSquare(page, 'e2');
    await clickSquare(page, 'e5');
    await expect(sheet(page).getByRole('button')).toHaveCount(0);
  });

  test('flèches au clic droit, couleur selon la touche, clic gauche efface', async ({ page }) => {
    await rightDrag(page, 'e2', 'e4');
    await rightDrag(page, 'g1', 'f3', ['Shift']);
    const arrows = page.locator('svg[aria-hidden] g');
    await expect(arrows).toHaveCount(2);
    // Flèche de cavalier en L : un tracé à trois points (M … L … L …).
    const knight = await arrows.nth(1).locator('path').first().getAttribute('d');
    expect(knight?.match(/L/g)?.length).toBe(2);
    await expect(arrows.nth(1).locator('path').first()).toHaveAttribute('stroke', 'var(--arrow-g)');
    await clickSquare(page, 'd4');
    await expect(arrows).toHaveCount(0);
  });

  test('prémouvement joué dès que le bot a répondu', async ({ page }) => {
    await page.goto('/jouer?bot=sfmax&color=w');
    await clickSquare(page, 'e2');
    await clickSquare(page, 'e4');
    // Pendant que Stockfish réfléchit : prémouvement Cf3.
    await clickSquare(page, 'g1');
    await clickSquare(page, 'f3');
    await expect(page.locator('.hl-pre')).toHaveCount(2);
    await expect(sheet(page).getByRole('button', { name: /^Cf3/ })).toBeVisible({ timeout: 30_000 });
  });

  test('promotion : le choix de la pièce est proposé', async ({ page }) => {
    await page.goto('/analyse?fen=' + encodeURIComponent('8/4P3/8/8/8/8/k7/4K3 w - - 0 1'));
    await clickSquare(page, 'e7');
    await clickSquare(page, 'e8');
    const dialog = page.getByRole('dialog', { name: 'Choisis la pièce de promotion' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cavalier' }).dispatchEvent('pointerdown');
    await expect(page.getByRole('list', { name: 'Feuille de partie' }).getByRole('button', { name: /e8=C/ })).toBeVisible();
  });
});
