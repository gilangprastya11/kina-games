// node tests/browser/shot.mjs <out-folder> <width>x<height> name=url [name=url …]
import { launch } from './browser.mjs';
const [out, size, ...jobs] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
setTimeout(() => {
  console.log('gave up after 60 s');
  process.exit(1);
}, 60000).unref();
const browser = await launch();
await Promise.all(
  jobs.map(async (job) => {
    const [name, ...rest] = job.split('=');
    const page = await browser.newPage({ viewport: { width, height } });
    page.on('pageerror', (e) => console.log(name, 'ERROR', e.message));
    page.on(
      'console',
      (m) => ['error', 'warning'].includes(m.type()) && console.log(name, m.type(), m.text().slice(0, 400)),
    );
    await page.goto(rest.join('='));
    await page
      .waitForFunction(() => window.ready, null, { timeout: 25000 })
      .catch((e) => console.log(name, e.message));
    await page.screenshot({ path: `${out}/${name}.png` });
  }),
);
await browser.close();
