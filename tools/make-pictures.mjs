// Makes the menu pictures. Run it after changing a game's icon or a model.
// Needs `npm run dev` in another window.
//   node tools/make-pictures.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from '../tests/browser/browser.mjs';

const URL = process.env.KINA_URL ?? 'http://localhost:5199/';
mkdirSync('public/pictures', { recursive: true });
const browser = await launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.log(e.message));
await page.goto(`${URL}tools/pictures/page.html`);
await page.waitForFunction(() => window.ready, null, { timeout: 30_000 });
for (const id of await page.evaluate(() => window.games)) {
  const picture = await page.evaluate((game) => window.photograph(game), id);
  const bytes = Buffer.from(picture.split(',')[1], 'base64');
  writeFileSync(`public/pictures/${id}.webp`, bytes);
  console.log(id.padEnd(14), `${(bytes.length / 1024).toFixed(0)} KB`);
}
await browser.close();
