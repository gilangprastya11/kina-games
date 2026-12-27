// Background music: old folk tunes that belong to everybody, played by a small
// orchestra of real instruments (see tools/sounds/music.py).
import { audioContext, channel, musicAllowed, playBuffer, whenUnlocked } from './audio.js';
import { fileUrl } from './files.js';

const T = {
  twinkle:
    '60 60 67 67 69 69 67:2 65 65 64 64 62 62 60:2 67 67 65 65 64 64 62:2 67 67 65 65 64 64 62:2 60 60 67 67 69 69 67:2 65 65 64 64 62 62 60:2',
  jacques:
    '60 62 64 60 60 62 64 60 64 65 67:2 64 65 67:2 67:.5 69:.5 67:.5 65:.5 64 60 67:.5 69:.5 67:.5 65:.5 64 60 60 55 60:2 60 55 60:2',
  lamb: '64 62 60 62 64 64 64:2 62 62 62:2 64 67 67:2 64 62 60 62 64 64 64 64 62 62 64 62 60:4',
  joy: '64 64 65 67 67 65 64 62 60 60 62 64 64:1.5 62:.5 62:2 64 64 65 67 67 65 64 62 60 60 62 64 62:1.5 60:.5 60:2',
  lullaby:
    '64:.5 64:.5 67:2 64:.5 64:.5 67:2 64:.5 67:.5 72 71 69 69 67 62:.5 64:.5 65 62 62:.5 64:.5 65:2 62:.5 65:.5 71:.5 69:.5 67 71 72:3',
  together:
    '67:1.5 69:.5 67:.5 65:.5 64 60 60 62 55 55 64 60 60 67:1.5 69:.5 67:.5 65:.5 64 60 60 62 55 55 60:3 62 55 55 64 60 60 62 55 55 64 60 60 67:1.5 69:.5 67:.5 65:.5 64 60 60 62 55 55 60:3',
  macdonald:
    '60 60 60 55 57 57 55:2 64 64 62 62 60:3 55 60 60 60 55 57 57 55:2 64 64 62 62 60:3 55:.5 55:.5 60 60 60 55:.5 55:.5 60 60 60:2 60:.5 60:.5 60 60:.5 60:.5 60 60:.5 60:.5 60:.5 60:.5 60 60 60 60 60 55 57 57 55:2 64 64 62 62 60:4',
};

export const parseTune = (text) =>
  text.split(' ').map((n) => {
    const [midi, beats = 1] = n.split(':').map(Number);
    return { midi, beats };
  });

export const TUNES = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, parseTune(v)]));

const HOME_SONG = 'together'; // "The more we get together"
// In a game the music stays behind the voice. At home nobody speaks, so there it is
// this many times louder; softer than that a phone hardly lets you hear it.
const HOME_VOLUME = 6;

const MOMENT = 400; // milliseconds
const REST = 2500; // a breath of silence before the song starts again
let playing = null;
let turn = 0; // which song was asked for last
let timer = 0;

/** The home screen has its own song. */
export const playHomeSong = () => playMusic(HOME_SONG, HOME_VOLUME);

export function playMusic(name, volume = 1) {
  stopMusic();
  if (!musicAllowed()) return;
  const mine = turn;
  whenUnlocked(async () => {
    // The first touch often opens a game: then this song need not be downloaded.
    await new Promise((done) => setTimeout(done, MOMENT));
    if (mine !== turn) return;
    try {
      const file = await fetch(fileUrl(`sounds/music/${name}.mp3`));
      const song = await audioContext().decodeAudioData(await file.arrayBuffer());
      const start = () => {
        if (mine !== turn) return;
        playing = playBuffer(song, { to: 'music', volume, fadeIn: 0.6 });
        playing.source.onended = () => {
          if (mine === turn) timer = setTimeout(start, REST);
        };
      };
      start();
    } catch {
      // No music today; the game goes on.
    }
  });
}

export function stopMusic() {
  turn++;
  clearTimeout(timer);
  if (channel('music')) playing?.fadeOut(0.5);
  playing = null;
}
