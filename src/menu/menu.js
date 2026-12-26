// The list of toys. Each picture is a real 3D model from its own game,
// photographed by tools/make-pictures.mjs.
import { fileUrl } from '../core/files.js';
import { holdButton } from '../parent/hold-button.js';

// A full address, because the style sheet that uses it lives in another folder.
const smallPicture = (place) => new URL(fileUrl(`worlds/small/${place}.webp`), document.baseURI).href;

export class Menu {
  constructor(element, games, stage, { open, parents }) {
    this.element = element;
    this.stage = stage;
    this.scroll = 0;

    const top = document.createElement('div');
    top.className = 'menu-top';
    top.append(holdButton('Orang tua: tahan', parents));

    const gap = document.createElement('div');
    gap.className = 'stage-gap';

    const list = document.createElement('ul');
    list.className = 'toys';
    for (const game of games) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'toy';
      button.dataset.game = game.id;
      button.style.setProperty('--mat', game.mat);
      if (game.place) button.style.setProperty('--place', `url(${smallPicture(game.place)})`);
      const mat = document.createElement('span');
      mat.className = 'mat';
      const picture = new Image();
      picture.alt = '';
      picture.decoding = 'async';
      picture.src = fileUrl(`pictures/${game.id}.webp`);
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = game.title;
      button.append(mat, picture, name);
      button.addEventListener('click', () => open(game));
      const li = document.createElement('li');
      li.append(button);
      list.append(li);
    }
    const box = document.createElement('div');
    box.className = 'toybox';
    box.append(list);
    element.append(gap, box, top);
    // The family is drawn on the canvas behind this layer: pass touches on.
    element.addEventListener('pointerdown', (e) => {
      if (e.target === element) stage.canvas.dispatchEvent(new PointerEvent('pointerdown', e));
    });
  }

  show() {
    this.element.hidden = false;
    this.element.scrollTop = this.scroll;
  }

  hide() {
    this.scroll = this.element.scrollTop;
    this.element.hidden = true;
  }
}
