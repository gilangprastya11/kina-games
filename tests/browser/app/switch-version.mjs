// A new version opens by itself, but never during a game or in the parents' corner.
import { installUpdate, publishUpdate } from './new-version.mjs';
import { openSite } from './site.mjs';
import { ready, report, visit } from './visit.mjs';

const LONGER_THAN_QUIET = 6500; // see QUIET in src/app/updates.js

export async function switchVersion() {
  const site = await openSite();
  const { page } = await visit({ minutes: 20 });
  await page.addInitScript(() => (window.playingSince = sessionStorage.getItem('kina-playing-since')));
  await page.goto(site.url);
  await ready(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  // This mark disappears when the page opens again.
  await page.evaluate(() => (window.oldVisit = true));
  const stayed = () => page.evaluate(() => !!window.oldVisit);
  await page.waitForTimeout(LONGER_THAN_QUIET);
  report(await stayed(), 'the first visit does not open twice');

  await page.locator('.toy').first().click();
  await page.waitForFunction(() => window.kina.play);
  const html = await site.read('index.html');
  await publishUpdate(site, 'index.html', html.replace('<body', '<body data-version="next"'));
  await installUpdate(page);
  await page.waitForTimeout(LONGER_THAN_QUIET);
  report((await stayed()) && (await page.evaluate(() => !!window.kina.play)), 'a game is never interrupted');

  const panel = () =>
    page.evaluate(() => {
      const open = document.createElement('div');
      open.className = 'panel';
      document.getElementById('overlay').append(open);
      return window.kina.menu();
    });
  await panel();
  await page.waitForTimeout(LONGER_THAN_QUIET);
  report(await stayed(), "the parents' corner is never interrupted");

  await page.evaluate(() => document.querySelector('#overlay .panel').remove());
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() =>
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })),
    );
    await page.waitForTimeout(1000);
  }
  report(await stayed(), 'the menu waits while she touches it');

  await page.waitForFunction(() => !window.oldVisit && window.ready, null, { timeout: 15_000 });
  const version = await page.evaluate(() => document.body.dataset.version);
  report(version === 'next', 'on the menu the new version opens by itself');
  const minutes = (Date.now() - (await page.evaluate(() => Number(window.playingSince)))) / 60_000;
  report(minutes < 2, 'the play time goes on in the new version');

  await page.evaluate(() => (window.oldVisit = true));
  await page.waitForTimeout(LONGER_THAN_QUIET);
  report(await stayed(), 'the new version opens only once');
  site.close();
}
