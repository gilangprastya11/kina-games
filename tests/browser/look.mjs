// Full-size pictures of a few games, a moment after they open.
//   node tests/browser/look.mjs <out-folder> <WxH> <pixel ratio> game,game…   ("menu" works too)
// With MODELS=<folder> it shows other model files, to compare.
import { mkdirSync, readFileSync } from 'node:fs';
import { launch } from './browser.mjs';

const [out, size, ratio, names] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const URL = process.env.KINA_URL ?? 'http://localhost:5199/';
mkdirSync(out, { recursive: true });
setTimeout(() => {
  console.log('Stopped after 60 seconds.');
  process.exit(1);
}, 60_000).unref();

const browser = await launch();
const queue = names.split(',');

async function worker() {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(ratio) });
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  page.on(
    'console',
    (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)),
  );
  if (process.env.MODELS) {
    await page.route('**/models/**/*.bin*', (route) => {
      const file = new globalThis.URL(route.request().url()).pathname.split('/models/')[1];
      return route.fulfill({ body: readFileSync(`${process.env.MODELS}/${file}`) });
    });
  }
  await page.goto(URL);
  await page.waitForFunction(() => window.ready, null, { timeout: 30_000 });
  while (queue.length) {
    const name = queue.shift();
    await page.evaluate((g) => (g === 'menu' ? window.kina.menu() : window.kina.open(g)), name);
    await page.waitForTimeout(name === 'menu' ? 2500 : 1800);
    await page.screenshot({ path: `${out}/${name}.png` });
    const info = await page.evaluate(() => {
      const { renderer } = window.kina.stage;
      const { calls, triangles } = renderer.info.render;
      return `ratio ${renderer.getPixelRatio().toFixed(2)}, ${calls} calls, ${triangles} triangles`;
    });
    console.log(name.padEnd(12), info);
  }
}
await Promise.all([worker(), worker()]);
await browser.close();
