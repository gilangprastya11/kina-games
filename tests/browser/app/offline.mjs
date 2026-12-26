// After one visit the game also opens without internet.
import { ready, report, visit } from './visit.mjs';

export async function offline(url) {
  const { context, page } = await visit();
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready);

  await context.setOffline(true);
  await page.reload();
  await ready(page);

  await page.evaluate(() => window.kina.open('ciluk-ba'));
  await page.waitForTimeout(500);
  report(await page.evaluate(() => !!window.kina.play), 'plays without internet');
}
