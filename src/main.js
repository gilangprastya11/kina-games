// Starts the app and moves between the menu and the games.
import '@fontsource-variable/fredoka';
import './style.css';
import { Stage } from './core/stage.js';
import { Input } from './core/input.js';
import { Fx } from './core/fx.js';
import { HintHand } from './core/hint-hand.js';
import { Play } from './core/play.js';
import { unlockAudio } from './core/audio.js';
import { playAmbience } from './core/ambience.js';
import { playMusic, stopMusic } from './core/music.js';
import { sfx } from './core/sfx.js';
import { loadSounds } from './core/sounds.js';
import { hush, missing, refreshRecordings, say } from './core/voice.js';
import { loadFamilyVoice } from './core/family-voice.js';
import { GAMES } from './games/index.js';
import { Menu } from './menu/menu.js';
import { loadModels } from './kit/models.js';
import { loadWorld } from './core/world.js';
import { MenuScene } from './menu/scene.js';
import { ParentCorner } from './parent/corner.js';
import { RestTimer } from './parent/rest-timer.js';
import { ANIMALS } from './kit/animals.js';
import { FAMILY_IDS } from './characters/family.js';

const $ = (id) => document.getElementById(id);
const stage = new Stage($('world'));
const input = new Input(stage);
const fx = new Fx(stage.scene);
const hintHand = new HintHand(stage);
const home = $('home');
const cover = $('cover');

let current = null; // { play, game }
let menuScene = null;
let busy = false;

const parents = new ParentCorner($('overlay'));
const rest = new RestTimer($('overlay'), () => showMenu());
const menu = new Menu($('menu'), GAMES, stage, {
  open: (game) => openGame(game),
  parents: () => parents.open(),
});

function firstTouch() {
  unlockAudio();
  refreshRecordings();
  window.removeEventListener('pointerdown', firstTouch);
}
window.addEventListener('pointerdown', firstTouch);
window.addEventListener('pointerdown', unlockAudio); // iPad pauses sound in the background

/** Close the curtain, change the scene, open the curtain. */
async function through(change, ready) {
  if (busy) return;
  busy = true;
  cover.className = 'closed';
  try {
    await Promise.all([new Promise((r) => setTimeout(r, 380)), ready]);
    await change();
    stage.render();
    await new Promise((r) => requestAnimationFrame(r));
  } finally {
    // Whatever happens, the curtain opens again.
    cover.className = '';
    busy = false;
  }
}

function leave() {
  hush();
  stopMusic();
  current?.play.dispose();
  current = null;
  menuScene?.dispose();
  menuScene = null;
}

async function startGame(game) {
  leave();
  if (game.place) await stage.world.show(game.place);
  else stage.world.hide();
  menu.hide();
  home.hidden = false;
  const play = new Play({ stage, input, fx, hintHand });
  current = { play, game };
  play.background(...game.sky);
  game.start(play);
  if (game.tune !== null) playMusic(game.tune ?? 'twinkle');
  playAmbience(game.place);
  setTimeout(() => current?.play === play && say(game.say ?? game.title), 350);
}

function openGame(game) {
  sfx.pop();
  rest.start();
  return through(() => startGame(game), game.place && loadWorld(game.place));
}

async function startMenu() {
  leave();
  await stage.world.show('meadow');
  home.hidden = true;
  const play = new Play({ stage, input, fx, hintHand });
  menuScene = play;
  MenuScene(play);
  playAmbience('meadow');
  menu.show();
}

const showMenu = () => through(startMenu);

home.addEventListener('click', () => {
  sfx.pop(0.8);
  showMenu();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) hush();
});
// Two-finger zoom and long-press menus would interrupt play.
for (const type of ['gesturestart', 'dblclick', 'contextmenu']) {
  document.addEventListener(type, (e) => e.preventDefault());
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // The browser tests run several small steps per frame to save time.
  for (let i = 0; i < window.kina.speed; i++) {
    (current?.play ?? menuScene)?.update(dt);
    fx.update(dt);
  }
  stage.adapt(dt);
  stage.render();
  requestAnimationFrame(frame);
}

const loading = $('loading');
loadFamilyVoice();
const sounds = loadSounds().catch(() => {}); // Silent, but still a game.
await loadModels([...FAMILY_IDS, ...ANIMALS, 'anakAyam', 'jago', 'dino', 'food', 'props'], (part) =>
  loading.style.setProperty('--part', part),
);
await sounds;
await startMenu();
menu.drawPictures().then(() => {
  document.body.classList.add('ready');
  setTimeout(() => loading.remove(), 500);
  window.ready = true;
});
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

// Used by the browser tests: lets them follow the same hints Kina sees.
window.kina = {
  speed: 1,
  games: GAMES.map((g) => g.id),
  open: (id) => startGame(GAMES.find((g) => g.id === id)),
  menu: startMenu,
  stage,
  /** Lines spoken by the tablet because the family voice lacks them. */
  missing: () => [...missing],
  get play() {
    return current?.play;
  },
};

requestAnimationFrame(frame);
