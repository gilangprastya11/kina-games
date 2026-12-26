// What the games can ask for. The names say what happens, not how it sounds.
import { playNote, playSound } from './sounds.js';

const between = (low, x, high) => Math.min(high, Math.max(low, x));
const plain = (name, options) => () => playSound(name, options);
/** Effects that go up a little each time, for counting and stretching. */
const rising =
  (name, options) =>
  (pitch = 1) =>
    playSound(name, { ...options, rate: between(0.6, pitch, 1.7) });

export const sfx = {
  // Touching and moving
  pop: rising('pop', { volume: 0.7, vary: 0.03 }),
  tick: plain('tick', { volume: 0.5 }),
  click: plain('click', { volume: 0.8 }),
  boing: plain('boing', { volume: 0.6 }),
  whoosh: plain('whoosh', { volume: 0.6 }),
  drop: plain('drop', { volume: 0.8 }),
  // Well done!
  good: plain('good', { volume: 0.8, vary: 0 }),
  chime: plain('chime', { volume: 0.8, vary: 0 }),
  tada: plain('tada', { volume: 0.8, vary: 0 }),
  twinkle: plain('twinkle', { volume: 0.6, vary: 0.02 }),
  yay: plain('yay', { volume: 0.5, vary: 0.03 }),
  // People
  giggle: plain('giggle', { volume: 0.7, vary: 0.04 }),
  kiss: plain('kiss', { volume: 0.8 }),
  puff: plain('puff', { volume: 0.8 }),
  slurp: plain('slurp', { volume: 0.7 }),
  crunch: plain('crunch', { volume: 0.8 }),
  // Things
  balloon: rising('balloon', { volume: 0.55, vary: 0.04 }),
  bubble: plain('bubble', { volume: 0.7, vary: 0.12 }),
  bubblePop: rising('bubblePop', { volume: 0.8, vary: 0.04 }),
  splash: plain('splash', { volume: 0.7 }),
  shower: plain('shower', { volume: 0.6 }),
  scrub: plain('scrub', { volume: 0.55, vary: 0.08, gap: 0.26 }),
  squeak: plain('squeak', { volume: 0.5 }),
  peel: plain('peel', { volume: 0.7 }),
  paper: plain('paper', { volume: 0.7 }),
  crack: plain('crack', { volume: 0.8 }),
  tumble: plain('tumble', { volume: 0.8, vary: 0.03 }),
  coin: plain('coin', { volume: 0.6 }),
  engine: plain('engine', { volume: 0.6, vary: 0.02 }),
  honk: plain('honk', { volume: 0.55, vary: 0.02 }),
};

// Made as loud as the voice by tools/sounds/louder.py.
const animal = (name, volume = 0.9) => plain(name, { volume, vary: 0.03 });

export const animalSound = {
  sapi: animal('sapi'),
  kucing: animal('kucing'),
  ayam: animal('ayam'),
  bebek: animal('bebek'),
  domba: animal('domba'),
  gajah: animal('gajah'),
  jago: animal('jago'),
  anakAyam: animal('anakAyam', 0.6),
  dino: animal('dino', 0.8),
};

/** A note on the toy xylophone. */
export const bell = (midi, { volume = 0.3, delay = 0, length } = {}) =>
  playNote('note', midi, { volume: volume * 2, delay, length });

let bowed;
/** A note on the violin; the one before it fades, as on a real string. */
export function bow(midi) {
  bowed?.fadeOut(0.25);
  bowed = playNote('bow', midi, { volume: 1.5, fadeIn: 0.03 });
}
