import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/jouer', '/jouer?bot=mathis', '/cours', '/cours/principes', '/exercices', '/ouvertures', '/ouvertures/sicnajdorf', '/analyse/precision', '/ouvertures/explorer?coups=d4_d5_Bf4', '/ouvertures/systemes/londres', '/ouvertures/systemes/londres/attaque', '/jouer?ouverture=guide:londres', '/jouer?bot=custom-1350&ouverture=guide:caro-kann', '/mats', '/mats/c-caro', '/parties', '/parties/siecle', '/revue', '/stats', '/analyse'];

for (const r of ROUTES) {
  test(`pas de débordement horizontal : ${r}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(r);
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}
