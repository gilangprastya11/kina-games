// One short code for everything in public/. It changes when any file changes.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

export function filesVersion(folder = 'public') {
  const hash = createHash('sha256');
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name !== 'sw.js')
    .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/'))
    .sort();
  for (const file of files) hash.update(file).update(readFileSync(file));
  return hash.digest('hex').slice(0, 10);
}
