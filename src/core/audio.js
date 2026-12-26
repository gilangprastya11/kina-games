// The mixing desk: every sound of the game goes through one of these channels.
import { settings } from './settings.js';

const LEVELS = { effects: 1.1, music: 0.3, ambience: 0.38, voice: 1 };
const QUIET = 0.35; // how much of the music is left while somebody speaks

let ac;
const channels = {};
const waiting = []; // things to start once the first touch allows sound

export function unlockAudio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    limiter.connect(ac.destination);
    // Music and nature step back together when somebody speaks.
    channels.back = ac.createGain();
    channels.back.connect(limiter);
    for (const [name, level] of Object.entries(LEVELS)) {
      channels[name] = ac.createGain();
      channels[name].gain.value = level;
      channels[name].connect(name === 'music' || name === 'ambience' ? channels.back : limiter);
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? ac.suspend() : ac.resume()));
    waiting.splice(0).forEach((start) => start());
  }
  // `suspended` before the first touch, `interrupted` on an iPhone after a call.
  if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
}

export const soundState = () => ac?.state ?? 'waiting for a touch';

export const audioContext = () => ac;
export const channel = (name) => channels[name];

/** Run now, or at the first touch: browsers keep quiet until then. */
export const whenUnlocked = (start) => (ac ? start() : waiting.push(start));

/** Music and nature sounds become soft for a while, so words are easy to hear. */
export function makeRoomForVoice(seconds) {
  const g = channels.back.gain;
  const now = ac.currentTime;
  g.cancelScheduledValues(now);
  g.setTargetAtTime(QUIET, now, 0.06);
  g.setTargetAtTime(1, now + seconds, 0.35);
}

/**
 * Play a decoded sound, starting `from` seconds into it.
 * Returns a handle that can fade it out.
 */
export function playBuffer(
  buffer,
  { to = 'effects', volume = 1, rate = 1, pan = 0, delay = 0, fadeIn = 0, from = 0, length } = {},
) {
  const at = ac.currentTime + delay;
  const source = ac.createBufferSource();
  const gain = ac.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  gain.gain.setValueAtTime(fadeIn ? 0 : volume, at);
  if (fadeIn) gain.gain.linearRampToValueAtTime(volume, at + fadeIn);
  if (pan && ac.createStereoPanner) {
    const side = ac.createStereoPanner();
    side.pan.value = pan;
    source.connect(gain).connect(side).connect(channels[to]);
  } else source.connect(gain).connect(channels[to]);
  source.start(at, from);
  const fadeOut = (seconds = 0.2, from = ac.currentTime) => {
    gain.gain.cancelScheduledValues(from);
    gain.gain.setTargetAtTime(0, from, seconds / 3);
    source.stop(from + seconds * 1.6);
  };
  if (length && length < buffer.duration / rate) fadeOut(0.15, at + length);
  return { source, fadeOut };
}

export const musicAllowed = () => settings.music;
