// Is every file of the published game there, and the right one?
// Compares the website with the game built on this computer in dist/.
//   node tests/browser/live.mjs https://kina.example.com/
import { readFileSync } from 'node:fs';

const site = process.argv[2];
const AT_ONCE = 8;
setTimeout(() => {
  console.log('Stopped after 60 seconds.');
  process.exit(1);
}, 60_000).unref();

const worker = await (await fetch(`${site}sw.js`, { cache: 'no-store' })).text();
const files = JSON.parse(worker.match(/const FILES = (\[.*?\]);/s)[1]);
const wrong = [];
let bytes = 0;
const queue = [...files];
async function check() {
  while (queue.length) {
    const file = queue.shift();
    const path = file.replace('./', '').split('?')[0] || 'index.html';
    const answer = await fetch(site + file.replace('./', ''));
    const there = Buffer.from(await answer.arrayBuffer());
    bytes += there.length;
    let same = false;
    try {
      same = there.equals(readFileSync(`dist/${path}`));
    } catch {
      // This computer's build has no such file.
    }
    if (!answer.ok || !same) wrong.push(`${answer.status} ${path}`);
  }
}
await Promise.all(Array.from({ length: AT_ONCE }, check));
console.log(
  `${files.length - wrong.length} of ${files.length} files are right, ${(bytes / 1e6).toFixed(1)} MB`,
);
wrong.forEach((file) => console.log('  different:', file));
process.exit(wrong.length ? 1 : 0);
