// Soft nature behind the outdoor worlds: birds, waves, crickets.
import { audioContext, musicAllowed, playBuffer, whenUnlocked } from './audio.js';
import { fileUrl } from './files.js';

const PLACES = {
  meadow: 'birds',
  sunset: 'birds',
  street: 'birds',
  farm: 'farm',
  beach: 'waves',
  night: 'crickets',
};
const BLEND = 2.5; // seconds in which one round melts into the next

const recordings = new Map(); // loaded once, they are used often
let now = null;
let current = null;
let turn = 0;
let timer = 0;

const load = (name) => {
  if (!recordings.has(name)) {
    const ready = fetch(fileUrl(`sounds/nature/${name}.mp3`))
      .then((r) => r.arrayBuffer())
      .then((b) => audioContext().decodeAudioData(b));
    recordings.set(name, ready);
    ready.catch(() => recordings.delete(name)); // Try again next time.
  }
  return recordings.get(name);
};

export function playAmbience(place) {
  const name = musicAllowed() ? PLACES[place] : undefined;
  if (name === current) return;
  current = name;
  const mine = ++turn;
  clearTimeout(timer);
  now?.fadeOut(1);
  now = null;
  if (!name) return;
  whenUnlocked(async () => {
    try {
      const sound = await load(name);
      const round = () => {
        if (mine !== turn) return;
        now = playBuffer(sound, { to: 'ambience', fadeIn: BLEND, length: sound.duration - BLEND });
        timer = setTimeout(round, (sound.duration - BLEND) * 1000);
      };
      round();
    } catch {
      // Without nature the game is still fine.
    }
  });
}
