// The list of toys. Each picture is a real 3D model from its own game,
// photographed once when the app starts.
import * as THREE from 'three';
import { holdButton } from '../parent/hold-button.js';

export class Menu {
  constructor(element, games, stage, { open, parents }) {
    this.element = element;
    this.stage = stage;
    this.items = [];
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
      if (game.place) button.style.setProperty('--place', `url(./worlds/small/${game.place}.webp)`);
      const mat = document.createElement('span');
      mat.className = 'mat';
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 300;
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = game.title;
      button.append(mat, canvas, name);
      button.addEventListener('click', () => open(game));
      const li = document.createElement('li');
      li.append(button);
      list.append(li);
      this.items.push({ game, canvas });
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

  /** Photograph one toy per frame, so the app never freezes. */
  async drawPictures() {
    const { renderer, scene: world } = this.stage;
    const size = 420;
    const target = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace });
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
    const scene = new THREE.Scene();
    scene.environment = world.environment;
    scene.environmentIntensity = 0.75;
    const sun = new THREE.DirectionalLight('#fff3df', 2.4);
    sun.position.set(-3, 5, 6);
    scene.add(new THREE.HemisphereLight('#ffffff', '#ffd9c2', 1.4), sun);
    const pixels = new Uint8Array(size * size * 4);
    const bounds = new THREE.Box3();
    const ball = new THREE.Sphere();

    for (const { game, canvas } of this.items) {
      const toy = game.icon();
      scene.add(toy);
      bounds.setFromObject(toy).getBoundingSphere(ball);
      const d = (ball.radius * 0.94) / Math.sin((camera.fov * Math.PI) / 360);
      camera.position.set(ball.center.x, ball.center.y + d * 0.12, ball.center.z + d);
      camera.lookAt(ball.center);
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
      renderer.setRenderTarget(null);
      paint(canvas, pixels, size);
      canvas.classList.add('drawn');
      scene.remove(toy);
      toy.traverse((o) => o.geometry?.userData.shared || o.geometry?.dispose());
      await new Promise((r) => requestAnimationFrame(r));
    }
    target.dispose();
  }
}

/** WebGL pixels come upside down. Crop to the toy and let it fill its picture. */
function paint(canvas, pixels, size) {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = size;
  const image = new ImageData(size, size);
  let [left, right, top, bottom] = [size, 0, size, 0];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const from = ((size - 1 - y) * size + x) * 4;
      const to = (y * size + x) * 4;
      const a = pixels[from + 3];
      image.data[to + 3] = a;
      if (a < 8) continue;
      for (let k = 0; k < 3; k++) image.data[to + k] = Math.min(255, (pixels[from + k] * 255) / a);
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  sheet.getContext('2d').putImageData(image, 0, 0);
  const [w, h] = [right - left, bottom - top];
  const k = Math.min(canvas.width / w, canvas.height / h);
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(sheet, left, top, w, h, (canvas.width - w * k) / 2, canvas.height - h * k, w * k, h * k);
}
