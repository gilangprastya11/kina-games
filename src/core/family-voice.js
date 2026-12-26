// The family voice: every line of the games in a few private files, made with
// tools/voice. Like the photos it is never part of the public code. Without it
// the tablet's own voice speaks.
const lists = import.meta.glob('/family-voice/voice.json', { eager: true, import: 'default' });
const files = import.meta.glob('/family-voice/voice-*.bin', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** key -> [part, start, length]; `habis-2` is another way to say `habis`. */
const places = lists['/family-voice/voice.json'];
const addresses = Object.keys(files).map((_, i) => files[`/family-voice/voice-${i}.bin`]);

const loading = new Map(); // part -> its download
const last = new Map(); // key -> the version heard last time

export const hasFamilyVoice = () => Boolean(places && addresses.length);

/** Download one part once; after a failure the next call tries again. */
function loadPart(part) {
  if (!loading.has(part)) {
    const download = fetch(addresses[part])
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`voice: ${r.status}`))))
      .catch((e) => {
        loading.delete(part);
        throw e;
      });
    loading.set(part, download);
  }
  return loading.get(part);
}

/** One small download for every part, for the background. */
export const familyVoiceJobs = () =>
  hasFamilyVoice() ? addresses.map((_, part) => () => loadPart(part)) : [];

const versionsOf = (key) =>
  Object.keys(places).filter((k) => k.startsWith(key) && /^(-\d+)?$/.test(k.slice(key.length)));

/** The sound of one line as an mp3, or nothing. Never the same version twice in a row. */
export async function familyClip(key) {
  if (!hasFamilyVoice()) return null;
  const versions = versionsOf(key);
  const fresh = versions.filter((k) => k !== last.get(key));
  const choices = fresh.length ? fresh : versions;
  if (!choices.length) return null;
  const chosen = choices[Math.floor(Math.random() * choices.length)];
  last.set(key, chosen);
  const [part, start, length] = places[chosen];
  return (await loadPart(part)).slice(start, start + length);
}
