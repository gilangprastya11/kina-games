// Speaks to Kina. A recording made on this tablet comes first, then the family
// voice, and otherwise the tablet's own Indonesian voice reads the words.
import { settings } from './settings.js';
import { unlockAudio, audioContext, channel, makeRoomForVoice } from './audio.js';
import { familyClip } from './family-voice.js';
import { loadRecordings } from './recordings.js';

const clips = new Map(); // key -> AudioBuffer
let playing;
let turn = 0; // which line is the newest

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

export async function say(text) {
  if (!settings.voice || !text) return;
  hush();
  const mine = turn;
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
    if (performance.now() - asked < TOO_LATE) play(sound);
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
}

function tabletVoice(text) {
  const voice = indonesianVoice();
  if (!voice) return; // An English voice would teach the wrong sounds.
  const u = new SpeechSynthesisUtterance(text.toLowerCase());
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.85;
  u.pitch = 1.25;
  window.speechSynthesis.speak(u);
  if (channel('voice')) makeRoomForVoice(1.5);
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
