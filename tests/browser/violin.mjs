// The violin bow must follow the finger in every direction. Also takes pictures of
// the bow pulled as far as it goes: it must still lie on the strings. Needs the development server.
//   node tests/browser/violin.mjs [tablet|phone|wide]
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';

const SIZES = { tablet: [1180, 820], phone: [390, 844], wide: [844, 390] };
const size = process.argv[2] ?? 'tablet';
const [width, height] = SIZES[size];
const URL = process.env.KINA_URL ?? 'http://localhost:5199/';
const shots = '.shots/violin';
mkdirSync(shots, { recursive: true });
setTimeout(() => process.exit(1), 60_000).unref();
const browser = await launch();
const page = await browser.newPage({ viewport: { width, height } });
let failed = false;
const report = (ok, words) => {
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${size}: ${words}`);
};
page.on('pageerror', (e) => report(false, e.message));
await page.goto(URL);
await page.waitForFunction(() => window.ready, null, { timeout: 30_000 });
await page.evaluate(() => window.kina.open('biola'));
await page.waitForTimeout(1500);

/** The middle of the bow on the screen; the game's hint starts there. */
const bow = () =>
  page.evaluate(() => {
    const { play, stage } = window.kina;
    const { at } = play.hint();
    return stage.toScreen(stage.camera.position.clone().set(at.x, at.y, at.z));
  });

async function drag(dx, dy, steps = 8) {
  const from = await bow();
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= steps; i++)
    await page.mouse.move(from.x + (dx * i) / steps, from.y + (dy * i) / steps);
  const to = await bow();
  await page.mouse.up();
  return { x: to.x - from.x, y: to.y - from.y };
}

const step = Math.min(width, height) * 0.06;
const ways = { right: [1, 0], up: [0, -1], left: [-1, 0], down: [0, 1] };
for (const [name, [x, y]] of Object.entries(ways)) {
  const moved = await drag(x * step, y * step);
  const miss = Math.hypot(moved.x - x * step, moved.y - y * step) / step;
  report(miss < 0.12, `the bow follows the finger ${name} (${Math.round(miss * 100)} % off)`);
}

// Pictures of the bow pulled too far. Few steps, so the round is not won yet.
const ends = { pegs: [0.25, -0.45], tail: [-0.25, 0.45], tip: [0.5, 0.35], handle: [-0.5, -0.35] };
for (const [name, [x, y]] of Object.entries(ends)) {
  await drag(x * width, y * height, 2);
  await page.screenshot({ path: `${shots}/${size}-${name}.png` });
}
await browser.close();
process.exit(failed ? 1 : 0);
