// Plays every game the way Kina would: it follows the game's own hints with
// real taps and drags until the round is won.
//   node tests/browser/run.mjs [tablet|phone|wide] [game,game…]
import { mkdirSync, writeFileSync } from 'node:fs';
import { NEEDS, VISITORS } from '../../src/games/needs.js';
import { launch } from './browser.mjs';

const HELPING_HAND = ['props/pointer', 'props/cuff'];

const SIZES = { tablet: [1180, 820], phone: [390, 844], wide: [844, 390] };
const size = process.argv[2] ?? 'tablet';
const only = process.argv[3]?.split(',');
const URL = process.env.KINA_URL ?? 'http://localhost:5199/';
const WORKERS = Number(process.env.WORKERS ?? 5);
const ROUNDS = Number(process.env.ROUNDS ?? 2); // how often to win each game
const LIMIT = 32_000 + (ROUNDS - 1) * 4000; // per game
const shots = `.shots/${size}`;
mkdirSync(shots, { recursive: true });
setTimeout(() => {
  console.log('Stopped: the whole run took longer than 100 seconds.');
  process.exit(1);
}, 100_000).unref();

const [width, height] = SIZES[size];
const browser = await launch();
const results = [];
const used = {}; // game -> model files used before the first win, and in total; for tools/find-needs.mjs

const readHint = () => {
  const { play, stage } = window.kina;
  const h = play.hint?.();
  if (!h || !h.at) return { wins: play.wins };
  const spot = (t) => {
    const v = stage.camera.position.clone();
    if (t.isObject3D) t.getWorldPosition(v);
    else v.set(t.x, t.y, t.z ?? 0);
    return stage.toScreen(v);
  };
  return { wins: play.wins, type: h.type, from: spot(h.at), to: h.to ? spot(h.to) : null };
};

const usedFiles = async (page) =>
  (await page.evaluate(() => [...window.kina.used])).filter((file) => !HELPING_HAND.includes(file)).sort();

async function playGame(page, id) {
  const errors = [];
  const note = (e) => errors.push(e.message ?? e.text());
  const onConsole = (m) => m.type() === 'error' && !m.text().includes('404') && note(m);
  page.on('pageerror', note);
  page.on('console', onConsole);
  const start = Date.now();
  let actions = 0;
  let hint = {};
  let firstRound = null; // the model files of the first round
  let away = null; // since when the hint points outside the screen
  await page.evaluate((g) => {
    window.kina.used.clear();
    return window.kina.open(g);
  }, id);
  await page.waitForTimeout(500);
  while (Date.now() - start < LIMIT && !errors.length) {
    hint = await page.evaluate(readHint);
    if (hint.wins && !firstRound) firstRound = await usedFiles(page);
    if (hint.wins >= ROUNDS) break;
    if (!hint.type) {
      await page.waitForTimeout(50);
      continue;
    }
    const spots = [hint.from, hint.to].filter(Boolean);
    const outside = spots.find((p) => p.x < 2 || p.y < 2 || p.x > width - 2 || p.y > height - 2);
    if (outside) {
      // Somebody may still be popping up; it only counts if it stays that way.
      away ??= Date.now();
      if (Date.now() - away < 1500) {
        await page.waitForTimeout(50);
        continue;
      }
      errors.push(`off screen: ${JSON.stringify(outside)}`);
    }
    away = null;
    for (const p of spots) {
      if (p.x < 78 && p.y < 78) errors.push(`under the home button: ${JSON.stringify(p)}`);
    }
    if (!actions) await page.screenshot({ path: `${shots}/${id}.png` });
    await page.mouse.move(hint.from.x, hint.from.y);
    await page.mouse.down();
    if (hint.type === 'drag') {
      for (let i = 1; i <= 8; i++) {
        await page.mouse.move(
          hint.from.x + ((hint.to.x - hint.from.x) * i) / 8,
          hint.from.y + ((hint.to.y - hint.from.y) * i) / 8,
        );
        await page.waitForTimeout(6);
      }
    }
    if (hint.type === 'hold') await page.waitForTimeout(900);
    await page.mouse.up();
    actions++;
    await page.waitForTimeout(25);
  }
  await page.screenshot({ path: `${shots}/${id}-end.png` });
  page.off('pageerror', note);
  page.off('console', onConsole);
  const total = await usedFiles(page);
  used[id] = { firstRound: firstRound ?? total, total };
  const forgotten = [
    ...used[id].firstRound.filter((file) => !NEEDS[id].includes(file)),
    ...total.filter((file) => !NEEDS[id].includes(file) && !VISITORS[id].includes(file)),
  ];
  if (forgotten.length) errors.push(`run tools/find-needs.mjs, needs.js lacks ${forgotten}`);
  if (!(hint.wins >= ROUNDS) && !errors.length) errors.push(`not finished after ${actions} actions`);
  results.push({
    id,
    ok: !errors.length,
    seconds: ((Date.now() - start) / 1000).toFixed(1),
    actions,
    errors,
  });
}

const first = await browser.newPage({ viewport: { width, height } });
await first.goto(URL);
await first.waitForFunction(() => window.ready, null, { timeout: 30_000 });
const queue = (await first.evaluate(() => window.kina.games)).filter((g) => !only || only.includes(g));

async function worker(page) {
  // The family on the menu must not count as people of the first game.
  await page.waitForFunction(() => window.kina.used.has('props/hat_ember'), null, { timeout: 30_000 });
  await page.evaluate(() => (window.kina.speed = 4));
  while (queue.length) await playGame(page, queue.shift());
}
const pages = [first];
for (let i = 1; i < Math.min(WORKERS, queue.length); i++) {
  const page = await browser.newPage({ viewport: { width, height } });
  pages.push(page);
}
await Promise.all(
  pages.map(async (page) => {
    if (page !== first) {
      await page.goto(URL);
      await page.waitForFunction(() => window.ready, null, { timeout: 30_000 });
    }
    await worker(page);
  }),
);
const spoken = await Promise.all(pages.map((page) => page.evaluate(() => window.kina.missing())));
const missing = [...new Set(spoken.flat())];
await browser.close();
writeFileSync(`${shots}/used.json`, JSON.stringify(used));

for (const r of results)
  console.log(
    `${r.ok ? 'ok  ' : 'FAIL'} ${r.id.padEnd(13)} ${r.seconds}s  ${r.actions} actions ${r.errors.slice(0, 2).join(' | ').slice(0, 300)}`,
  );
const failed = results.filter((r) => !r.ok).length;
if (missing.length) console.log(`not in the family voice: ${missing.join(' | ')}`);
console.log(`${size}: ${results.length - failed}/${results.length} games won`);
process.exit(failed ? 1 : 0);
