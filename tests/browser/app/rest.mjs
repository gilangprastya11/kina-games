// The toys go to sleep when the play time chosen by the parents is over.
import { ready, report, visit } from './visit.mjs';

const MINUTE = 60_000;

export async function rest(url) {
  const { page } = await visit({ minutes: 5 });
  await page.clock.install();
  await page.goto(url);
  await page.clock.runFor(4000);
  await ready(page);

  await page.locator('.toy').first().click();
  await page.clock.runFor(MINUTE);
  const tooEarly = await page.locator('.rest').count();

  await page.clock.fastForward(5 * MINUTE);
  await page.clock.runFor(1500);
  const asleep = await page.locator('.rest').count();
  report(!tooEarly && asleep === 1, 'the toys go to sleep after the chosen time');
}
