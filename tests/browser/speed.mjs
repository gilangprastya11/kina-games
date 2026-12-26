// How long does the first visit take on a middling phone with mobile internet?
// Needs `npm run build` and `npm run preview`.
//   node tests/browser/speed.mjs
import { launch } from './browser.mjs';

const URL = process.env.KINA_URL ?? 'http://localhost:5198/';
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const MOBILE_INTERNET = {
  offline: false,
  latency: 150,
  downloadThroughput: (10 * 1e6) / 8, // 10 megabits a second
  uploadThroughput: (3 * 1e6) / 8,
};
const SLOWER_CHIP = 4;

setTimeout(() => {
  console.log('Stopped after 60 seconds.');
  process.exit(1);
}, 60_000).unref();

const browser = await launch();
const page = await (await browser.newContext(PHONE)).newPage();
const device = await page.context().newCDPSession(page);
await device.send('Network.enable');
await device.send('Network.emulateNetworkConditions', MOBILE_INTERNET);
await device.send('Emulation.setCPUThrottlingRate', { rate: SLOWER_CHIP });

let bytes = 0;
device.on('Network.dataReceived', (e) => (bytes += e.encodedDataLength || e.dataLength));
const start = Date.now();
const note = (words) =>
  console.log(
    `${((Date.now() - start) / 1000).toFixed(1).padStart(5)} s  ${(bytes / 1e6).toFixed(1)} MB  ${words}`,
  );

await page.goto(URL, { waitUntil: 'commit' });
await page.waitForFunction(() => window.ready, null, { timeout: 55_000 });
note('the menu can be used');

await page.locator('.toy').nth(4).tap();
await page.waitForFunction(() => window.kina.play && !document.querySelector('#cover.closed'), null, {
  timeout: 30_000,
});
note('the first game is open, tapped at once');
await page.waitForFunction(() => window.allLoaded, null, { timeout: 40_000 });
note('every game is ready');
await browser.close();
process.exit();
