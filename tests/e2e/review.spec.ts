import { expect, test } from '@playwright/test';

const PGN = `[White "Paul Morphy"]\n[Black "Duc de Brunswick"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 {[%clk 0:01:00]} 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`;

test('import PGN, analyse complète, précision et notes', async ({ page }) => {
  await page.goto('/revue');
  await page.getByRole('button', { name: 'Importer un PGN ou une FEN' }).first().click();
  await page.locator('textarea').fill(PGN);
  await page.getByRole('button', { name: /Importer et analyser/ }).click();
  await page.waitForURL(/\/revue\/[0-9a-f-]{36}/);
  await expect(page.getByText('Précision').first()).toBeVisible({ timeout: 180_000 });
  await expect(page.getByRole('cell').first()).toBeVisible();
  // Morphy très précis, au moins un coup brillant.
  // Le chiffre s'anime (CountUp) : on attend la valeur finale.
  await expect.poll(async () => parseFloat((await page.locator('p.text-\\[28px\\]').first().innerText()).replace(',', '.')), { timeout: 5000 }).toBeGreaterThan(90);
  await expect(page.getByRole('table').getByRole('rowheader', { name: /Brillant/ })).toBeVisible();
  // La partie apparaît dans la liste, analysée.
  await page.goto('/revue');
  await expect(page.getByText('contre Duc de Brunswick').first()).toBeVisible();
});
