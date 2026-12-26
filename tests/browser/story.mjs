// A strip of pictures of a game while it is being played, also from the middle
// of a drag. Good for seeing if hands, bows and curtains are in the right place.
//   node tests/browser/story.mjs <out-folder> <WxH> game,game… [pictures] [seconds between]
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { launch } from './browser.mjs';

const [out, size, names, count = 6, pause = 0.9] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const URL = process.env.KINA_URL ?? 'http://localhost:5199/';
mkdirSync(out, { recursive: true });
setTimeout(() => {
  console.log('Stopped after 80 seconds.');
  process.exit(1);
}, 80_000).unref();

const readHint = () => {
  const { play, stage } = window.kina;
  const h = play.hint?.();
  if (!h?.at) return null;
  const spot = (t) => {
    const v = stage.camera.position.clone();
    if (t.isObject3D) t.getWorldPosition(v);
    else v.set(t.x, t.y, t.z ?? 0);
    return stage.toScreen(v);
  };
  return { type: h.type, from: spot(h.at), to: h.to ? spot(h.to) : null };
};

async function story(browser, name) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log(name, 'ERROR', e.message));
  page.on('console', (m) => m.type() === 'error' && console.log(name, m.text().slice(0, 200)));
  await page.goto(URL);
  await page.waitForFunction(() => window.ready, null, { timeout: 30_000 });
  await page.evaluate((g) => window.kina.open(g), name);
  await page.waitForTimeout(1600);
  const shots = [await page.screenshot()];
  while (shots.length < Number(count)) {
    const h = await page.evaluate(readHint);
    if (h) {
      const { from, to } = h;
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      if (h.type === 'drag') {
        const part = (k) => page.mouse.move(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k);
        for (let k = 0; k <= 0.6; k += 0.1) await part(k).then(() => page.waitForTimeout(25));
        await page.waitForTimeout(150);
        shots.push(await page.screenshot());
        for (let k = 0.7; k <= 1.01; k += 0.1) await part(k).then(() => page.waitForTimeout(25));
      }
      if (h.type === 'hold') await page.waitForTimeout(900);
      await page.mouse.up();
    }
    await page.waitForTimeout(pause * 1000);
    if (shots.length < Number(count)) shots.push(await page.screenshot());
  }
  await page.close();
  const across = width > height ? 3 : 6;
  const w = Math.round((width > height ? 1800 : 1800) / across);
  const h = Math.round((w * height) / width);
  const small = await Promise.all(shots.map((s) => sharp(s).resize(w, h).toBuffer()));
  const rows = Math.ceil(small.length / across);
  await sharp({ create: { width: across * w, height: rows * h, channels: 3, background: '#fff' } })
    .composite(small.map((input, i) => ({ input, left: (i % across) * w, top: Math.floor(i / across) * h })))
    .jpeg({ quality: 85 })
    .toFile(`${out}/${name}.jpg`);
}

const browser = await launch();
const queue = names.split(',');
const worker = async () => {
  while (queue.length) await story(browser, queue.shift());
};
await Promise.all([worker(), worker(), worker(), worker()]);
await browser.close();
