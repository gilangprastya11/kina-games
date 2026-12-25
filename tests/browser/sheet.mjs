// Puts several screenshots on one page, to look at many games at once.
//   node tests/browser/sheet.mjs <folder> <out.png> <columns> <cell width> name,name…
import { existsSync, readFileSync } from 'node:fs';
import { launch } from './browser.mjs';

const [folder, out, columns, cell, names] = process.argv.slice(2);
setTimeout(() => process.exit(1), 40_000).unref();
const cells = names
  .split(',')
  .filter((n) => existsSync(`${folder}/${n}.png`))
  .map(
    (n) =>
      `<figure><img src="data:image/png;base64,${readFileSync(`${folder}/${n}.png`, 'base64')}"><figcaption>${n}</figcaption></figure>`,
  );
const browser = await launch();
const page = await browser.newPage({ viewport: { width: Number(columns * cell), height: 200 } });
await page.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${columns},1fr)}figure{margin:0;position:relative}
img{width:100%;display:block}figcaption{position:absolute;right:4px;top:2px;font:14px sans-serif;background:#fffc}</style>${cells.join('')}`);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
