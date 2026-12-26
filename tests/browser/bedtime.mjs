// Curtains and blanket must follow the finger: a tap closes nothing, half a pull
// closes half, and a whole pull closes it. Needs the development server.
//   node tests/browser/bedtime.mjs
import { launch } from './browser.mjs';

const URL = process.env.KINA_URL ?? 'http://localhost:5199/';
setTimeout(() => process.exit(1), 60_000).unref();
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
await page.goto(URL);
await page.waitForFunction(() => window.ready, null, { timeout: 30_000 });
await page.evaluate(() => window.kina.open('tidur'));
await page.waitForTimeout(1500);

/** Where the game's own hint starts and ends, on the screen. */
const hint = () =>
  page.evaluate(() => {
    const { play, stage } = window.kina;
    const h = play.hint();
    const spot = (t) => {
      const v = stage.camera.position.clone();
      if (t.isObject3D) t.getWorldPosition(v);
      else v.set(t.x, t.y, t.z ?? 0);
      return stage.toScreen(v);
    };
    return { type: h.type, from: spot(h.at), to: h.to && spot(h.to) };
  });

async function pull({ from, to }, part) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++)
    await page.mouse.move(
      from.x + ((to.x - from.x) * part * i) / 8,
      from.y + ((to.y - from.y) * part * i) / 8,
    );
  await page.mouse.up();
  await page.waitForTimeout(500);
}

let failed = false;
const report = (ok, words) => {
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`);
};
for (const thing of ['left curtain', 'right curtain', 'blanket']) {
  const start = await hint();
  const way = Math.hypot(start.to.x - start.from.x, start.to.y - start.from.y);
  const moved = async () => {
    const now = await hint();
    return Math.hypot(now.from.x - start.from.x, now.from.y - start.from.y) / way;
  };
  await pull(start, 0);
  report((await moved()) < 0.02, `${thing}: a tap closes nothing`);
  await pull(start, 0.4);
  const half = await moved();
  report(
    half > 0.2 && half < 0.6,
    `${thing}: a small pull moves it a little and it stays (${half.toFixed(2)})`,
  );
  await pull(await hint(), 1);
  const next = await hint();
  report(
    next.type !== 'drag' || Math.hypot(next.from.x - start.from.x, next.from.y - start.from.y) > way * 0.5,
    `${thing}: a whole pull closes it`,
  );
}
await browser.close();
process.exit(failed ? 1 : 0);
