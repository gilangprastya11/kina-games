// The home screen has its own song. It starts with the first touch, comes back
// after a game and follows the music switch.
import { ready, report, visit } from './visit.mjs';

const SONG = 'music/together.mp3';

async function open(url, settings) {
  const { page } = await visit(settings);
  let asked = 0;
  page.on('request', (r) => r.url().includes(SONG) && asked++);
  await page.goto(url);
  await ready(page);
  return { page, asked: () => asked };
}

export async function homeSong(url) {
  const home = await open(url);
  await home.page.touchscreen.tap(500, 120);
  await home.page.waitForTimeout(1500);
  report(home.asked() === 1, 'the home song starts with the first touch');

  const game = await open(url);
  await game.page.locator('.toy').nth(2).tap();
  await game.page.waitForTimeout(1500);
  report(game.asked() === 0, 'the home song does not slow down the first game');
  await game.page.locator('#home').tap();
  await game.page.waitForTimeout(1500);
  report(game.asked() === 1, 'the home song plays again after a game');

  const quiet = await open(url, { music: false });
  await quiet.page.touchscreen.tap(500, 120);
  await quiet.page.waitForTimeout(1500);
  report(quiet.asked() === 0, 'no home song when the music is off');
}
