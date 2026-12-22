import { expect, test } from '@playwright/test';
import { clickSquare } from './helpers';

test('guide : du système au chapitre, rejoué sans faute', async ({ page }) => {
  await page.goto('/ouvertures');
  await page.getByRole('link', { name: /Système de Londres.*chapitres/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Système de Londres' })).toBeVisible();
  await page.getByRole('link', { name: /le pion b2 empoisonné/ }).click();
  await page.getByRole('radio', { name: /À toi de jouer/ }).click();
  const sheet = page.getByRole('list', { name: 'Feuille de partie' });
  // 1.d4 d5 2.Ff4 c5 3.e3 Db6 4.Cc3 Dxb2 5.Cxd5
  for (const [i, [a, b]] of [['d2', 'd4'], ['c1', 'f4'], ['e2', 'e3'], ['b1', 'c3'], ['c3', 'd5']].entries()) {
    await clickSquare(page, a);
    await clickSquare(page, b);
    await expect(sheet.getByRole('button')).toHaveCount(Math.min(9, i * 2 + 2), { timeout: 5000 });
  }
  await expect(page.getByText('Sans faute.')).toBeVisible();
  await page.getByRole('link', { name: 'Système de Londres' }).first().click();
  await expect(page.getByText('1 sur 8 rejoués sans faute')).toBeVisible();
});

test('explorateur : recherche par nom, puis suites connues', async ({ page }) => {
  await page.goto('/ouvertures/explorer');
  await page.getByRole('searchbox').fill('caro kann');
  await page.getByRole('button', { name: /^B10 Défense Caro-Kann/ }).first().click();
  const tag = page.getByRole('region', { name: 'Ouverture', exact: true });
  await expect(tag).toContainText('Défense Caro-Kann');
  await expect(tag.getByRole('link', { name: /Guide/ })).toHaveAttribute('href', '/ouvertures/systemes/caro-kann');
  await expect(page.getByRole('heading', { name: 'Suites connues' })).toBeVisible();
});

test('partie d\'entraînement : le bot suit le guide, l\'ouverture est nommée, l\'écart signalé', async ({ page }) => {
  await page.goto('/jouer?bot=leo&ouverture=guide:londres');
  const sheet = page.getByRole('list', { name: 'Feuille de partie' });
  const study = page.getByRole('region', { name: 'Ouverture travaillée' });
  await study.getByRole('button', { name: 'Montrer les coups du guide' }).click();
  await expect(study).toContainText('d4');
  await clickSquare(page, 'd2');
  await clickSquare(page, 'd4');
  await expect(sheet.getByRole('button')).toHaveCount(2, { timeout: 20_000 });
  await expect(sheet.getByRole('button').nth(1)).toHaveText(/^(d5|Cf6)/);
  await expect(page.getByRole('region', { name: 'Ouverture', exact: true })).toBeVisible();
  await clickSquare(page, 'a2');
  await clickSquare(page, 'a3');
  await expect(study).toContainText('le guide jouait Ff4');
});

test('réglages : bot sur mesure, nulle refusée en début de partie, reprise depuis l\'accueil', async ({ page }) => {
  await page.goto('/jouer');
  // Le curseur ne répond qu'une fois la page hydratée : on réessaie jusqu'à voir le bot choisi.
  await expect(async () => {
    await page.getByRole('slider', { name: 'Elo du bot sur mesure' }).fill('700');
    await page.getByRole('slider', { name: 'Elo du bot sur mesure' }).fill('650');
    await expect(page.getByText(/^Elo 650/)).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Commencer la partie' }).click();
  await clickSquare(page, 'e2');
  await clickSquare(page, 'e4');
  await expect(page.getByRole('list', { name: 'Feuille de partie' }).getByRole('button')).toHaveCount(2, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Proposer la nulle' }).click();
  await expect(page.getByText('Il est trop tôt pour une nulle.').last()).toBeVisible();
  await page.goto('/');
  await page.getByRole('link', { name: /Reprendre ta partie contre Bot sur mesure \(650\)/ }).click();
  await expect(page.getByRole('list', { name: 'Feuille de partie' }).getByRole('button')).toHaveCount(2);
});
