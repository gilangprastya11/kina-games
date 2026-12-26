// The family voice: every line of the games in one private file, made with
// tools/voice. Like the photos it is never part of the public code. Without it
// the tablet's own voice speaks.
const lists = import.meta.glob('/family-voice/voice.json', { eager: true, import: 'default' });
const files = import.meta.glob('/family-voice/voice.bin', { eager: true, query: '?url', import: 'default' });

/** key -> [start, length] in the sound file; `habis-2` is another way to say `habis`. */
const places = lists['/family-voice/voice.json'];
const address = files['/family-voice/voice.bin'];

let loading;
const last = new Map(); // key -> the version heard last time

export const hasFamilyVoice = () => Boolean(places && address);

/** Download all lines once; after a failure the next call tries again. */
export function loadFamilyVoice() {
  if (!hasFamilyVoice()) return Promise.resolve(null);
  loading ??= fetch(address)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`voice: ${r.status}`))))
    .catch((e) => {
      loading = null;
      throw e;
    });
  return loading;
}

const versionsOf = (key) =>
  Object.keys(places).filter((k) => k.startsWith(key) && /^(-\d+)?$/.test(k.slice(key.length)));

/** The sound of one line as an mp3, or nothing. Never the same version twice in a row. */
export async function familyClip(key) {
  if (!hasFamilyVoice()) return null;
  const versions = versionsOf(key);
  const fresh = versions.filter((k) => k !== last.get(key));
  const choices = fresh.length ? fresh : versions;
  if (!choices.length) return null;
  const sounds = await loadFamilyVoice();
  const chosen = choices[Math.floor(Math.random() * choices.length)];
  last.set(key, chosen);
  const [start, length] = places[chosen];
  return sounds.slice(start, start + length);
}
