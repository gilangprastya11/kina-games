// Makes the big pictures in the README. Needs `npm run dev` in another window.
//   node tools/make-screenshots.mjs [game,game…]
// The repository is public, so games that show the real family photos are left out.
import { mkdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import { launch } from '../tests/browser/browser.mjs';

const URL = process.env.KINA_URL ?? 'http://localhost:5199/';
const OUT = 'docs/pictures';
const SCENES = 'menu,dino,salon,semangka,mandi-gajah,kue,planet,huruf,ayunan,piano';
const queue = (process.argv[2] ?? SCENES).split(',');

const showsPhotos = (id) => id !== 'menu' && /photos\.js/.test(readFileSync(`src/games/${id}.js`, 'utf8'));
const refused = queue.filter(showsPhotos);
if (refused.length) {
  console.log(`Not made, these show family photos: ${refused}`);
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const browser = await launch();

async function worker() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(URL);
  await page.waitForFunction(() => window.ready, null, { timeout: 30_000 });
  while (queue.length) {
    const id = queue.shift();
    const menu = id === 'menu';
    await page.setViewportSize({ width: 1280, height: menu ? 960 : 800 });
    await page.evaluate((g) => (g === 'menu' ? window.kina.menu() : window.kina.open(g)), id);
    await page.waitForTimeout(menu ? 2500 : 1800);
    const { size } = await sharp(await page.screenshot())
      .resize(menu ? 1280 : 800)
      .webp({ quality: 84 })
      .toFile(`${OUT}/${id}.webp`);
    console.log(id.padEnd(14), `${(size / 1024).toFixed(0)} KB`);
  }
}
await Promise.all([worker(), worker()]);
await browser.close();
