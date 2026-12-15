import type { Page } from '@playwright/test';

/** Centre d'une case de l'échiquier, en coordonnées de page. */
export async function squareCenter(page: Page, sq: string, orientation: 'w' | 'b' = 'w') {
  const board = page.getByRole('grid').first();
  await board.scrollIntoViewIfNeeded();
  const b = (await board.boundingBox())!;
  const f = 'abcdefgh'.indexOf(sq[0]);
  const r = +sq[1];
  const x = orientation === 'w' ? f : 7 - f;
  const y = orientation === 'w' ? 8 - r : r - 1;
  return { x: b.x + ((x + 0.5) * b.width) / 8, y: b.y + ((y + 0.5) * b.height) / 8 };
}

export async function clickSquare(page: Page, sq: string, o: 'w' | 'b' = 'w') {
  const p = await squareCenter(page, sq, o);
  await page.mouse.click(p.x, p.y);
}

export async function dragMove(page: Page, from: string, to: string, o: 'w' | 'b' = 'w') {
  const a = await squareCenter(page, from, o);
  const b = await squareCenter(page, to, o);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.mouse.up();
}

export async function rightDrag(page: Page, from: string, to: string, modifiers: ('Shift' | 'Alt' | 'Control')[] = []) {
  const a = await squareCenter(page, from);
  const b = await squareCenter(page, to);
  for (const m of modifiers) await page.keyboard.down(m);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(b.x, b.y, { steps: 5 });
  await page.mouse.up({ button: 'right' });
  for (const m of modifiers) await page.keyboard.up(m);
}
