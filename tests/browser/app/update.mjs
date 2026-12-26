// After an update the tablet saves the new files, not old copies that the
// browser or Cloudflare kept.
import { openSite } from './site.mjs';
import { ready, report, visit } from './visit.mjs';

const FILE = 'sounds/effects.json';

async function publishUpdate(site) {
  const worker = await site.read('sw.js');
  site.change(FILE, '{"updated":true}');
  site.change(
    'sw.js',
    worker.replace(/'kina-[0-9a-f]+'/, "'kina-next'").replace(/(FILES_VERSION = )'\w+'/, "$1'next'"),
  );
}

/** Lets the page find the new version and waits until the old files are gone. */
const installUpdate = (page) =>
  page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration()).update();
    for (let i = 0; i < 100; i++) {
      if ((await caches.keys()).join() === 'kina-next') return;
      await new Promise((done) => setTimeout(done, 200));
    }
    throw new Error('the new version was not installed');
  });

export async function update() {
  const site = await openSite();
  const { page } = await visit();
  await page.goto(site.url);
  await ready(page);
  await page.evaluate(() => navigator.serviceWorker.ready);

  await publishUpdate(site);
  await installUpdate(page);

  const saved = await page.evaluate(async (file) => (await caches.match(`./${file}`)).text(), FILE);
  report(saved.includes('updated'), 'an update replaces the files saved on the tablet');
  site.close();
}
