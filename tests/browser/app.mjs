// Checks the built game: offline play, voice recording, the rest timer and
// memory after opening every game twice. Needs `npm run build` and `npm run preview`.
//   node tests/browser/app.mjs
import { chromium } from 'playwright-core';

const URL = process.env.KINA_URL ?? 'http://localhost:5198/';
setTimeout(() => {
  console.log('Stopped after 60 seconds.');
  process.exit(1);
}, 60_000).unref();
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--use-angle=d3d11',
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--mute-audio',
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
  ],
});
let failed = false;
const report = (ok, words) => {
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`);
};

async function visit(settings) {
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true });
  if (settings)
    await context.addInitScript((s) => localStorage.setItem('kina-settings', s), JSON.stringify(settings));
  const page = await context.newPage();
  page.on('pageerror', (e) => report(false, `page error: ${e.message}`));
  return { context, page };
}
const ready = (page) => page.waitForFunction(() => window.ready, null, { timeout: 25_000 });
const holdDown = async (page, button) => {
  const b = await button.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1800);
  await page.mouse.up();
};

async function offline() {
  const { context, page } = await visit();
  await page.goto(URL);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await ready(page);
  await page.evaluate(() => window.kina.open('ciluk-ba'));
  await page.waitForTimeout(500);
  report(await page.evaluate(() => !!window.kina.play), 'plays without internet');
}

async function recording() {
  const { page } = await visit();
  await page.goto(URL);
  await ready(page);
  await holdDown(page, page.locator('.menu-top button'));
  const row = page.locator('.row', { hasText: 'KINA' }).first();
  await row.getByText('Rekam', { exact: true }).click();
  await page.waitForTimeout(900);
  await row.getByText('Berhenti').click();
  await row.getByText('Rekam ulang').waitFor({ timeout: 4000 });
  await row.getByText('Dengar').click();
  await page.reload();
  await ready(page);
  await holdDown(page, page.locator('.menu-top button'));
  report(await row.getByText('Hapus').isVisible(), 'a family recording is kept after a restart');
}

async function rest() {
  const { page } = await visit({ minutes: 5 });
  await page.clock.install();
  await page.goto(URL);
  await page.clock.runFor(4000);
  await ready(page);
  await page.locator('.toy').first().click();
  await page.clock.runFor(60_000);
  const early = await page.locator('.rest').count();
  await page.clock.fastForward(5 * 60_000);
  await page.clock.runFor(1500);
  report(!early && (await page.locator('.rest').count()) === 1, 'the toys go to sleep after the chosen time');
}

async function memory() {
  const { page } = await visit();
  await page.goto(URL);
  await ready(page);
  const round = () =>
    page.evaluate(async () => {
      for (const id of window.kina.games) {
        window.kina.open(id);
        await new Promise((r) => setTimeout(r, 130));
      }
      window.kina.menu();
      await new Promise((r) => setTimeout(r, 1200));
      const { geometries, textures } = window.kina.stage.renderer.info.memory;
      return { geometries, textures };
    });
  const [one, two] = [await round(), await round()];
  report(
    two.geometries <= one.geometries + 40 && two.textures <= one.textures + 3,
    `memory stays level (shapes ${one.geometries} then ${two.geometries}, textures ${one.textures} then ${two.textures})`,
  );
}

const jobs = { offline, recording, rest, memory };
await Promise.all(
  Object.entries(jobs).map(([name, job]) =>
    job().catch((e) => report(false, `${name}: ${e.message.split('\n')[0]}`)),
  ),
);
await browser.close();
process.exit(failed ? 1 : 0);
