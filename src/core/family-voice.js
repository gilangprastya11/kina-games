// The family voice: every line of the games in one private file, made with
// tools/voice. Like the photos it is never part of the public code. Without it
// the tablet's own voice speaks.
const files = import.meta.glob('/family-voice/voice.*', { eager: true, query: '?url', import: 'default' });

let places; // key -> [start, length] in the sound file
let sounds;

export async function loadFamilyVoice() {
  const list = files['/family-voice/voice.json'];
  const sound = files['/family-voice/voice.bin'];
  if (!list || !sound) return;
  try {
    const [a, b] = await Promise.all([fetch(list), fetch(sound)]);
    [places, sounds] = await Promise.all([a.json(), b.arrayBuffer()]);
  } catch {
    places = sounds = undefined; // No connection: the tablet's voice takes over.
  }
}

export const hasFamilyVoice = () => Boolean(places);

/** The sound of one line as an mp3, or nothing. */
export function familyClip(key) {
  if (!places || !Object.hasOwn(places, key)) return null;
  const [start, length] = places[key];
  return sounds.slice(start, start + length);
}
