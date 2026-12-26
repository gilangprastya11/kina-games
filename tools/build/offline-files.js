// Tells the service worker (public/sw.js) which files to save for playing offline.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const NOT_NEEDED = ['sw.js', 'CREDITS.md'];

export const offlineFiles = (version) => ({
  name: 'offline-files',
  apply: 'build',
  closeBundle() {
    const files = readdirSync('dist', { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && !NOT_NEEDED.includes(f.name))
      .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').replace(/^dist\//, ''))
      .sort();
    const hash = createHash('sha256');
    for (const f of files) hash.update(readFileSync(`dist/${f}`));
    const list = JSON.stringify(['./', ...files.filter((f) => f !== 'index.html').map((f) => `./${f}`)]);
    const worker = readFileSync('public/sw.js', 'utf8')
      .replace('const FILES = [];', `const FILES = ${list};`)
      .replace("'dev'", `'${version}'`)
      .replace("'kina-dev'", `'kina-${hash.digest('hex').slice(0, 10)}'`);
    writeFileSync('dist/sw.js', worker);
  },
});
