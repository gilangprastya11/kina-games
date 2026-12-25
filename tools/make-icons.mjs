// Photographs Kina for the app icons. Needs `npm run dev` in another window.
//   node tools/make-icons.mjs
import { launch } from '../tests/browser/browser.mjs';

const browser = await launch();
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.goto('http://localhost:5199/tools/icon.html');
  await page.waitForFunction(() => window.ready);
  await page.screenshot({ path: `public/icon-${size}.png` });
}
await browser.close();
