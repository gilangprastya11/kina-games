// Starts the app.
import '@fontsource-variable/fredoka';
import './styles/index.css';
import { Curtain } from './app/curtain.js';
import { loadGame, loadTheRest } from './app/loading.js';
import { Screens } from './app/screens.js';
import { Updates } from './app/updates.js';
import { soundState } from './core/audio.js';
import { listenForFirstTouch } from './core/first-touch.js';
import { Fx } from './core/fx.js';
import { HintHand } from './core/hint-hand.js';
import { Input } from './core/input.js';
import { Stage } from './core/stage.js';
import { hush, missing, refreshRecordings } from './core/voice.js';
import { GAMES } from './games/index.js';
import { used } from './kit/models.js';
import { Menu } from './menu/menu.js';
import { ParentCorner } from './parent/corner.js';
import { RestTimer } from './parent/rest-timer.js';

const $ = (id) => document.getElementById(id);
const stage = new Stage($('world'));
const tools = {
  stage,
  input: new Input(stage),
  fx: new Fx(stage.scene),
  hintHand: new HintHand(stage),
};

const parents = new ParentCorner($('overlay'));
const menu = new Menu($('menu'), GAMES, stage, {
  open: (game) => screens.toGame(game),
  parents: () => parents.open(),
});
const rest = new RestTimer($('overlay'), () => screens.toMenu());
const screens = new Screens({
  tools,
  menu,
  home: $('home'),
  curtain: new Curtain($('cover')),
  onPlay: () => rest.start(),
});
const updates = new Updates({
  // Not during a game, in the parents' corner, or while the toys sleep.
  isFree: () => screens.onMenu && !$('overlay').children.length,
  open: () => {
    rest.remember();
    screens.openAgain();
  },
});

listenForFirstTouch(refreshRecordings);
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
    screens.update(dt);
    tools.fx.update(dt);
  }
  stage.adapt(dt);
  stage.render();
  requestAnimationFrame(frame);
}

// Used by the browser tests: lets them follow the same hints Kina sees.
window.kina = {
  speed: 1,
  games: GAMES.map((g) => g.id),
  open: (id) => screens.startGame(GAMES.find((g) => g.id === id)),
  load: (id) => loadGame(GAMES.find((g) => g.id === id)),
  menu: () => screens.startMenu(),
  stage,
  used,
  sound: soundState,
  /** Lines spoken by the tablet because the family voice lacks them. */
  missing: () => [...missing],
  get play() {
    return screens.play;
  },
};

await screens.startMenu();
requestAnimationFrame(frame);
document.body.classList.add('ready');
setTimeout(() => $('loading').remove(), 500);
window.ready = true;

await screens.familyIsHere;
await loadTheRest();
window.allLoaded = true;
updates.start();
