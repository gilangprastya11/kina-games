// The shelf of games: look at it, open a toy by touch, go home again, and
// open the parents' corner by holding its button.
//   node tests/browser/menu.mjs
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';

const SIZES = { tablet: [1180, 820], phone: [390, 844], wide: [844, 390] };
const URL = process.env.KINA_URL ?? 'http://localhost:5199/';
setTimeout(() => {
  console.log('Stopped after 60 seconds.');
  process.exit(1);
}, 60_000).unref();
mkdirSync('.shots/menu', { recursive: true });
const browser = await launch();
const problems = [];

async function check(size) {
  const [width, height] = SIZES[size];
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true });
  const page = await context.newPage();
  const expect = (ok, words) => ok || problems.push(`${size}: ${words}`);
  page.on('pageerror', (e) => problems.push(`${size}: ${e.message}`));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${size}: ${m.text()}`));
  await page.goto(URL);
  await page.waitForFunction(() => window.ready, null, { timeout: 30_000 });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `.shots/menu/${size}.png` });

  const toys = await page.$$eval('.toy', (all) =>
    all.map((b) => b.getBoundingClientRect()).map((r) => Math.min(r.width, r.height)),
  );
  expect(toys.length >= 20, `only ${toys.length} toys`);
  expect(Math.min(...toys) >= 96, `smallest toy is ${Math.min(...toys)} px`);
  const sideways = await page.evaluate(() => document.querySelector('#menu').scrollWidth - innerWidth);
  expect(sideways <= 0, `menu is ${sideways} px too wide`);

  const toy = page.locator('.toy').nth(12);
  await toy.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.screenshot({ path: `.shots/menu/${size}-scrolled.png` });
  await toy.tap();
  await page
    .waitForFunction(() => window.kina.play?.hint, null, { timeout: 5000 })
    .catch(() => expect(false, 'toy did not open'));
  await page.waitForTimeout(900);
  await page.locator('#home').tap();
  await page
    .waitForFunction(() => !document.querySelector('#menu').hidden, null, { timeout: 5000 })
    .catch(() => expect(false, 'home did not work'));
  await page.waitForTimeout(900);

  await page.evaluate(() => (document.querySelector('#menu').scrollTop = 0));
  const hold = page.locator('.menu-top button');
  await hold.tap();
  await page.waitForTimeout(300);
  expect((await page.locator('#overlay').innerText()).trim() === '', 'a short tap opened the parents corner');
  const b = await hold.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(2600);
  await page.mouse.up();
  await page.waitForTimeout(500);
  expect((await page.locator('#overlay').innerText()).length > 40, 'holding did not open the parents corner');
  await page.screenshot({ path: `.shots/menu/${size}-parents.png` });
  await context.close();
}

await Promise.all(Object.keys(SIZES).map(check));
await browser.close();
console.log(problems.length ? problems.join('\n') : 'menu and parents corner: all fine');
process.exit(problems.length ? 1 : 0);
