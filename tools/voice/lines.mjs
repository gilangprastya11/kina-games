// Lists every line the games can say, read from the code itself.
//   node tools/voice/lines.mjs            prints { key: text }
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const NUMBERS = 'Satu Dua Tiga Empat Lima Enam Tujuh Delapan Sembilan Sepuluh'.split(' ');
const FAMILY = 'Kina Mamah Ayah Bubu Raline Akung Uti Nenek'.split(' ');
const ANIMALS = 'Sapi Kucing Ayam Bebek Domba Gajah'.split(' ');
const COLOURS = 'Merah Kuning Biru Hijau Ungu Oranye'.split(' ');
const HUGS = 'Ayah-Kina Kina-Mamah Akung-Raline Uti-Kina Mamah-Ayah Nenek-Kina Bubu-Kina'.split(' ');

/** Lines that the games put together while playing. */
const BUILT = [
  ...FAMILY,
  ...new Set(FAMILY.join('').toUpperCase()),
  ...NUMBERS,
  ...NUMBERS.slice(1, 6).map((n) => `${n} lilin!`),
  ...ANIMALS.flatMap((a) => [a, `Mana ${a}?`, `Ya, itu ${a}!`]),
  ...HUGS.map((pair) => `${pair.replace('-', ' sayang ')}!`),
  ...COLOURS.map((c) => `${c}!`),
  ...['Mata', 'Telinga', 'Pipi', 'Mulut'],
  ...['Lingkaran', 'Kotak', 'Segitiga', 'Bintang', 'Hati', 'Belah ketupat'],
  ...['Merkurius', 'Venus', 'Bumi', 'Mars', 'Jupiter', 'Saturnus', 'Uranus', 'Neptunus', 'Matahari'],
  ...['Hore!', 'Pintar!', 'Hebat!', 'Kina hebat!', 'Asyik!'],
  ...['Klik! Satu!', 'Klik! Dua!', 'Habis!'],
];

export const voiceKey = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function lines() {
  const src = new URL('../../src/', import.meta.url);
  const files = [
    ...readdirSync(new URL('games/', src)).map((f) => `games/${f}`),
    'main.js',
    'parent/rest-timer.js',
  ];
  const written = files.flatMap((f) =>
    [...readFileSync(new URL(f, src), 'utf8').matchAll(/\b(?:say: |say\(|win\()'([^']+)'/g)].map((m) => m[1]),
  );
  return Object.fromEntries([...BUILT, ...written].map((text) => [voiceKey(text), text]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(lines(), null, 1));
