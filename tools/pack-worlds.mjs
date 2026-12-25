// Turns the rendered worlds into small web pictures.
//   node tools/pack-worlds.mjs <folder with world-*.png>
import { mkdirSync, readdirSync } from 'node:fs';
import sharp from 'sharp';

const folder = process.argv[2] ?? '.art';
mkdirSync('public/worlds/small', { recursive: true });
for (const file of readdirSync(folder).filter((f) => /^world-.*\.png$/.test(f))) {
  const name = file.slice(6, -4);
  const info = await sharp(`${folder}/${file}`)
    .webp({ quality: 84, smartSubsample: true })
    .toFile(`public/worlds/${name}.webp`);
  // A small one for the card in the menu.
  await sharp(`${folder}/${file}`)
    .resize(480)
    .webp({ quality: 80 })
    .toFile(`public/worlds/small/${name}.webp`);
  console.log(name, `${info.width}x${info.height}`, `${(info.size / 1024) | 0} KB`);
}
