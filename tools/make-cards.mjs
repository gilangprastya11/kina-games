// Makes the small picture of every game in the README: the menu picture in
// front of the game's own place. Run it after `npm run pictures`.
//   node tools/make-cards.mjs
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';

const OUT = 'docs/pictures/games';
const [WIDTH, HEIGHT, TOY] = [440, 290, 262];

const corners = Buffer.from(
  `<svg width="${WIDTH}" height="${HEIGHT}"><rect width="100%" height="100%" rx="36"/></svg>`,
);

/** One line of a game's file, such as place: 'farm'. */
const setting = (code, name) => code.match(new RegExp(`^  ${name}: '([^']+)'`, 'm'))?.[1];

async function makeCard(id) {
  const code = readFileSync(`src/games/${id}.js`, 'utf8');
  const place = setting(code, 'place');
  const back = place
    ? sharp(`public/worlds/small/${place}.webp`).resize(WIDTH, HEIGHT).blur(1.5)
    : sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: setting(code, 'mat') } });
  const toy = await sharp(`public/pictures/${id}.webp`).resize(TOY).toBuffer();
  await back
    .composite([
      { input: toy, left: Math.round((WIDTH - TOY) / 2), top: HEIGHT - TOY - 10 },
      { input: corners, blend: 'dest-in' },
    ])
    .webp({ quality: 84 })
    .toFile(`${OUT}/${id}.webp`);
}

mkdirSync(OUT, { recursive: true });
const ids = readdirSync('public/pictures').map((file) => file.replace('.webp', ''));
await Promise.all(ids.map(makeCard));
console.log(`${ids.length} cards`);
