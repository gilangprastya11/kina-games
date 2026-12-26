// A voice recorded in the parents' corner is still there after a restart.
import { ready, report, visit } from './visit.mjs';

async function openParentsCorner(page) {
  const box = await page.locator('.menu-top button').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1800);
  await page.mouse.up();
}

export async function recording(url) {
  const { page } = await visit();
  await page.goto(url);
  await ready(page);
  await openParentsCorner(page);

  const row = page.locator('.row', { hasText: 'KINA' }).first();
  await row.getByText('Rekam', { exact: true }).click();
  await page.waitForTimeout(900);
  await row.getByText('Berhenti').click();
  await row.getByText('Rekam ulang').waitFor({ timeout: 4000 });
  await row.getByText('Dengar').click();

  await page.reload();
  await ready(page);
  await openParentsCorner(page);
  report(await row.getByText('Hapus').isVisible(), 'a family recording is kept after a restart');
}
