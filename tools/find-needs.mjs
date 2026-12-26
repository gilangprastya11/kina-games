// Writes src/games/needs.js: the model files every game uses. It combines what
// the robot saw while playing with the names written in the game's own code,
// because some people only visit in later rounds.
//   node tests/browser/run.mjs tablet      # and phone, and wide
//   node tools/find-needs.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ANIMALS } from '../src/kit/animals.js';
import { FOOD } from '../src/kit/food.js';
import { FAMILY_IDS } from '../src/characters/family.js';

const MODELS = readdirSync('public/models', { recursive: true })
  .map((f) => f.replaceAll('\\', '/'))
  .filter((f) => f.endsWith('.bin'))
  .map((f) => f.replace('.bin', ''));
const HELPING_HAND = ['props/pointer', 'props/cuff'];
const LISTS = { FAMILY_IDS, ANIMALS, FOOD: FOOD.map((f) => `food/${f}`) };

const seen = ['tablet', 'phone', 'wide']
  .map((size) => `.shots/${size}/used.json`)
  .filter(existsSync)
  .map((file) => JSON.parse(readFileSync(file, 'utf8')));

function written(code) {
  const words = new Set([...code.matchAll(/['"`]([\w]+)['"`]/g)].map((m) => m[1]));
  const lists = Object.keys(LISTS).filter((name) => new RegExp(`\\b${name}\\b`).test(code));
  return [
    ...MODELS.filter((file) => words.has(file.split('/').at(-1))),
    ...lists.flatMap((name) => LISTS[name]),
  ];
}

// These two choose people at random, so everybody has to be there at the start.
const RANDOM_PEOPLE = ['antar', 'ciluk-ba'];

const needs = {};
const visitors = {};
for (const file of readdirSync('src/games').filter((f) => !/^(index|needs)\.js$/.test(f))) {
  const code = readFileSync(`src/games/${file}`, 'utf8');
  const id = file.replace('.js', '');
  const first = new Set(seen.flatMap((games) => games[id]?.firstRound ?? []));
  const all = [...new Set([...seen.flatMap((games) => games[id]?.total ?? []), ...written(code)])]
    .filter((f) => MODELS.includes(f) && !HELPING_HAND.includes(f))
    .sort();
  const comesLater = (f) => FAMILY_IDS.includes(f) && !first.has(f) && !RANDOM_PEOPLE.includes(id);
  needs[id] = all.filter((f) => !comesLater(f));
  visitors[id] = all.filter(comesLater);
}
writeFileSync(
  'src/games/needs.js',
  `// The model files every game uses, so it can start as soon as they are there.
// Made by tools/find-needs.mjs; the robot test checks it.
export const NEEDS = ${JSON.stringify(needs, null, 2)};

/** People who only come after the first win; they are loaded during the first round. */
export const VISITORS = ${JSON.stringify(visitors, null, 2)};\n`,
);
console.log(
  Object.entries(needs)
    .map(([id, files]) => `${id}: ${files.length}+${visitors[id].length}`)
    .join(', '),
);
