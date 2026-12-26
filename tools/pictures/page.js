// Draws the picture of every game for the menu. Opened by make-pictures.mjs.
import { Stage } from '/src/core/stage.js';
import { GAMES } from '/src/games/index.js';
import { loadModels } from '/src/kit/models.js';
import { Photographer } from './photographer.js';

const everyModel = Object.keys(import.meta.glob('/public/models/**/*.bin')).map((path) =>
  path.replace('/public/models/', '').replace('.bin', ''),
);
await loadModels(everyModel);
const photographer = new Photographer(new Stage(document.getElementById('c')));

window.games = GAMES.map((game) => game.id);
window.photograph = (id) => photographer.picture(GAMES.find((game) => game.id === id).icon());
window.ready = true;
