import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** Tells the service worker which files to save for playing offline. */
const offline = {
  name: 'offline-files',
  apply: 'build',
  closeBundle() {
    const files = readdirSync('dist', { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && f.name !== 'sw.js')
      .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').replace(/^dist\//, ''))
      .sort();
    const hash = createHash('sha256');
    for (const f of files) hash.update(readFileSync(`dist/${f}`));
    const list = JSON.stringify(['./', ...files.filter((f) => f !== 'index.html').map((f) => `./${f}`)]);
    const worker = readFileSync('public/sw.js', 'utf8')
      .replace('const FILES = [];', `const FILES = ${list};`)
      .replace("'kina-dev'", `'kina-${hash.digest('hex').slice(0, 10)}'`);
    writeFileSync('dist/sw.js', worker);
  },
};

export default defineConfig({
  base: './', // works at a domain root or inside a sub-folder
  plugins: [offline],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { port: 5199, strictPort: true },
  preview: { port: 5198, strictPort: true },
  test: { include: ['tests/*.test.js'] },
});
