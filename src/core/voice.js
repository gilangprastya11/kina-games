// Speaks to Kina. A recording made on this tablet comes first, then the family
// voice, and otherwise the tablet's own Indonesian voice reads the words.
import { settings } from './settings.js';
import { unlockAudio, audioContext, channel, makeRoomForVoice } from './audio.js';
import { familyClip } from './family-voice.js';
import { loadRecordings } from './recordings.js';

const clips = new Map(); // key -> AudioBuffer
let playing;
let turn = 0; // changes when everything that is being said must stop
let speaking = Promise.resolve(); // done when the last line has been said

/** Lines that had no recording and no family voice, for the browser tests. */
export const missing = new Set();

export const voiceKey = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export async function refreshRecordings() {
  clips.clear();
  const ac = audioContext();
  if (!ac) return;
  for (const [key, blob] of await loadRecordings()) {
    try {
      clips.set(key, await ac.decodeAudioData(await blob.arrayBuffer()));
    } catch {
      // A damaged recording falls back to the tablet voice.
    }
  }
}

export function indonesianVoice() {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  return voices.find((v) => /^id|^in[-_]/i.test(v.lang)) ?? voices.find((v) => /^ms/i.test(v.lang));
}

const TOO_LATE = 3000; // milliseconds; after that the moment has passed
const LONGEST = 5000; // some tablets never tell that their voice has finished

/**
 * Say a line. It replaces what is being said now, or with `after` it waits for
 * its turn, so counting never skips a number. The promise is done when the line
 * has been said, or was replaced by another one.
 */
export function say(text, { after = false } = {}) {
  if (!settings.voice || !text) return Promise.resolve();
  const before = after ? speaking : null;
  if (!after) hush();
  speaking = speak(text, turn, before);
  return speaking;
}

async function speak(text, mine, before) {
  await before;
  if (mine !== turn) return;
  const asked = performance.now();
  const key = voiceKey(text);
  unlockAudio();
  try {
    const sound = clips.get(key) ?? (await familySound(key));
    if (mine !== turn) return; // Something newer is being said.
    if (!sound) {
      missing.add(text);
      return tabletVoice(text);
    }
    if (performance.now() - asked < TOO_LATE) await play(sound);
  } catch {
    if (mine === turn) tabletVoice(text);
  }
}

async function familySound(key) {
  const mp3 = await familyClip(key);
  return mp3 && audioContext().decodeAudioData(mp3);
}

function play(sound) {
  playing = audioContext().createBufferSource();
  playing.buffer = sound;
  playing.connect(channel('voice'));
  playing.start();
  makeRoomForVoice(sound.duration);
  const source = playing;
  // Before the first touch nothing sounds and nothing ends, so a clock helps.
  return new Promise((done) => {
    source.onended = done;
    setTimeout(done, sound.duration * 1000 + 300);
  });
}

function tabletVoice(text) {
  const voice = indonesianVoice();
  if (!voice) return; // An English voice would teach the wrong sounds.
  const u = new SpeechSynthesisUtterance(text.toLowerCase());
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.85;
  u.pitch = 1.25;
  if (channel('voice')) makeRoomForVoice(1.5);
  return new Promise((done) => {
    u.onend = u.onerror = done;
    setTimeout(done, LONGEST);
    window.speechSynthesis.speak(u);
  });
}

export function hush() {
  turn++;
  try {
    playing?.stop();
  } catch {
    // Already finished.
  }
  playing = null;
  window.speechSynthesis?.cancel();
}

globalThis.speechSynthesis?.getVoices(); // Starts loading the voice list early.
