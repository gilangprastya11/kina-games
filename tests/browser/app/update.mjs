// After an update the tablet saves the new files, not old copies that the
// browser or Cloudflare kept.
import { installUpdate, publishUpdate } from './new-version.mjs';
import { openSite } from './site.mjs';
import { ready, report, visit } from './visit.mjs';

const FILE = 'sounds/effects.json';

export async function update() {
  const site = await openSite();
  const { page } = await visit();
  await page.goto(site.url);
  await ready(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  // On the menu the new version would open by itself in the middle of this check.
  await page.evaluate(() => window.kina.open('ciluk-ba'));

  await publishUpdate(site, FILE, '{"updated":true}');
  await installUpdate(page);

  const saved = await page.evaluate(async (file) => (await caches.match(`./${file}`)).text(), FILE);
  report(saved.includes('updated'), 'an update replaces the files saved on the tablet');
  site.close();
}
