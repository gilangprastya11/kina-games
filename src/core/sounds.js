// The recordings behind every effect: real instruments, animals and things,
// packed in one file by tools/sounds. See public/sounds/CREDITS.md.
import { audioContext, playBuffer } from './audio.js';
import { fileUrl } from './files.js';

const GAP = 0.035; // seconds; the same sound twice at once only gets loud

const library = new Map(); // name -> [{ buffer, from }, …], a few versions of each
const last = new Map(); // name -> { version, time }

/** Where a sound really begins, so it answers a touch at once. */
function beginning(buffer) {
  const wave = buffer.getChannelData(0);
  let top = 0;
  for (const x of wave) top = Math.max(top, Math.abs(x));
  const first = wave.findIndex((x) => Math.abs(x) > top * 0.06);
  return Math.max(0, first / buffer.sampleRate - 0.003);
}

/** Fetch and decode everything, before the first touch. */
export async function loadSounds() {
  const [places, sounds] = await Promise.all([
    fetch(fileUrl('sounds/effects.json')).then((r) => r.json()),
    fetch(fileUrl('sounds/effects.bin')).then((r) => r.arrayBuffer()),
  ]);
  const decoder = new OfflineAudioContext(1, 1, 44100);
  await Promise.all(
    Object.entries(places).map(async ([name, versions]) => {
      const clips = versions.map(async ([start, length]) => {
        const buffer = await decoder.decodeAudioData(sounds.slice(start, start + length));
        return { buffer, from: beginning(buffer) };
      });
      library.set(name, await Promise.all(clips));
    }),
  );
}

const natural = (amount) => 1 + (Math.random() - 0.5) * 2 * amount;

/**
 * Play an effect. No two times are exactly the same, like in real life.
 * `gap`: the shortest time between two of them, for rubbing and brushing.
 */
export function playSound(name, { vary = 0.05, rate = 1, volume = 1, gap = GAP, ...options } = {}) {
  const ac = audioContext();
  const versions = library.get(name);
  if (!ac || !versions) return null;
  const before = last.get(name);
  const time = ac.currentTime + (options.delay ?? 0);
  if (before && Math.abs(time - before.time) < gap) return null;
  let version = Math.floor(Math.random() * versions.length);
  if (version === before?.version) version = (version + 1) % versions.length;
  last.set(name, { version, time });
  const { buffer, from } = versions[version];
  return playBuffer(buffer, {
    ...options,
    from,
    rate: rate * natural(vary),
    volume: volume * natural(vary),
  });
}

/** Play a note on an instrument that was recorded every few notes. */
export function playNote(instrument, midi, options = {}) {
  const ac = audioContext();
  let nearest = null;
  for (const name of library.keys()) {
    const [kind, note] = name.split('.');
    if (kind !== instrument) continue;
    if (nearest === null || Math.abs(note - midi) < Math.abs(nearest - midi)) nearest = Number(note);
  }
  if (!ac || nearest === null) return null;
  const [{ buffer, from }] = library.get(`${instrument}.${nearest}`);
  return playBuffer(buffer, { ...options, from, rate: 2 ** ((midi - nearest) / 12) });
}
