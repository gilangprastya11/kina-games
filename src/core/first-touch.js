// Phones only allow sound after a touch, and they are strict about which one:
// a finger that lifts counts, a finger that goes down does not. A computer also
// accepts pressing the mouse. So every kind of touch tries again.
import { unlockAudio } from './audio.js';

const TOUCHES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];

/** Sound starts at the first touch, and again after a phone call or another app. */
export function listenForFirstTouch(then) {
  let first = true;
  const touched = () => {
    playLikeAVideo();
    unlockAudio();
    if (first) then();
    first = false;
  };
  // `capture`: also when a button keeps the touch to itself.
  for (const type of TOUCHES) window.addEventListener(type, touched, { capture: true, passive: true });
}

/** While Mamah records her voice, the microphone needs its own mode. */
export function useMicrophone(on) {
  if (navigator.audioSession) navigator.audioSession.type = on ? 'play-and-record' : 'playback';
}

let silence;

/** On an iPhone the switch on the side mutes games, but not videos. */
export function playLikeAVideo() {
  if (navigator.audioSession) {
    if (navigator.audioSession.type === 'auto') navigator.audioSession.type = 'playback';
    return;
  }
  // Older iPhones: a silent sound that keeps playing does the same.
  if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) return;
  silence ??= Object.assign(new Audio(silentSound()), { loop: true });
  if (silence.paused) silence.play().catch(() => {});
}

/** Half a second of nothing, as a .wav file. */
function silentSound() {
  const rate = 8000;
  const length = rate / 2;
  const file = new DataView(new ArrayBuffer(44 + length));
  const word = (at, text) => [...text].forEach((c, i) => file.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF');
  file.setUint32(4, 36 + length, true);
  word(8, 'WAVEfmt ');
  file.setUint32(16, 16, true);
  file.setUint16(20, 1, true);
  file.setUint16(22, 1, true);
  file.setUint32(24, rate, true);
  file.setUint32(28, rate, true);
  file.setUint16(32, 1, true);
  file.setUint16(34, 8, true);
  word(36, 'data');
  file.setUint32(40, length, true);
  for (let i = 0; i < length; i++) file.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([file], { type: 'audio/wav' }));
}
