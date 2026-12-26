// A small website that serves dist/ and lets browsers keep every file for four
// hours, like Cloudflare does. Files can be "changed" in memory only.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webp': 'image/webp',
};

export async function openSite() {
  const changed = new Map();
  const read = async (file) => changed.get(file) ?? (await readFile(`dist/${file}`));

  const server = createServer(async (request, response) => {
    const file = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html';
    try {
      const body = await read(file);
      const type = TYPES[extname(file)] ?? 'application/octet-stream';
      response.writeHead(200, { 'content-type': type, 'cache-control': 'max-age=14400' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, done));

  return {
    url: `http://localhost:${server.address().port}/`,
    read: async (file) => String(await read(file)),
    change: (file, text) => changed.set(file, text),
    close: () => server.close(),
  };
}
