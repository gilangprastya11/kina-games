// What every mini game receives: a private corner of the 3D world that is
// cleaned up completely when Kina goes back to the menu.
import * as THREE from 'three';
import { Tweens } from './tween.js';
import { sfx } from './sfx.js';
import { say } from './voice.js';
import { toy } from '../kit/materials.js';
import { mesh } from '../kit/shapes.js';

const PRAISE = ['Hore!', 'Pintar!', 'Hebat!', 'Kina hebat!', 'Asyik!'];
const HINT_AFTER = 4.5; // seconds without touching
const NEVER = new Promise(() => {});

export class Play {
  constructor({ stage, input, fx, hintHand }) {
    Object.assign(this, { stage, input, fx, hintHand });
    this.root = new THREE.Group();
    this.tw = new Tweens();
    this.ticks = [];
    this.people = [];
    this.wins = 0;
    this.time = 0;
    this.visitors = null; // a promise: the people of the next rounds are loaded
    this.hint = null; // () => ({ type: 'tap' | 'drag' | 'hold', at, to? })
    stage.scene.add(this.root);
  }

  get sfx() {
    return sfx;
  }

  /** Say a line and wait until it is finished; see core/voice.js. */
  async say(text, options) {
    await say(text, options);
    if (this.left) await NEVER; // She went home: the game must not go on.
  }

  add(object, x, y, z, parent = this.root) {
    if (x !== undefined) object.position.set(x, y ?? 0, z ?? 0);
    parent.add(object);
    if (object.animate) this.people.push(object);
    return object;
  }

  /** Shrink something away and throw it out. */
  async remove(object, duration = 0.2) {
    this.input.off(object);
    this.people = this.people.filter((p) => p !== object);
    if (duration) await this.tw.scale(object, 0.001, duration, 'in');
    object.removeFromParent();
    object.traverse((o) => {
      if (!o.geometry?.userData.shared) o.geometry?.dispose();
      if (o.isInstancedMesh) o.dispose();
      if (o.isSkinnedMesh) o.skeleton.dispose();
    });
  }

  /** Pop into view. */
  popIn(object, delay = 0, size = object.scale.x) {
    object.userData.base = new THREE.Vector3(size, size, size);
    object.scale.setScalar(0.001);
    return this.tw.scale(object, size, 0.45, 'outBack', { delay });
  }

  /** Quick squash, so every touch feels soft. */
  squash(object, amount = 0.16) {
    const base = (object.userData.base ??= object.scale.clone());
    object.scale.copy(base);
    const state = { k: 0 };
    return this.tw.to(state, { k: 1 }, 0.35, 'yoyo', {
      onUpdate: () =>
        object.scale.set(
          base.x * (1 + state.k * amount),
          base.y * (1 - state.k * amount),
          base.z * (1 + state.k * amount),
        ),
    });
  }

  on(object, handlers) {
    this.input.on(object, handlers);
  }

  any(handlers) {
    this.input.any(handlers);
  }

  /** Let a finger carry an object around on the plane z = `z`. */
  draggable(object, { z = object.position.z, lift = 0.5, start, move, end, ...rest }) {
    this.on(object, {
      ...rest,
      down: (p) => {
        this.tw.stop(object.position);
        object.userData.held = true;
        start?.(object, p);
        const at = p.at(z + lift);
        this.tw.to(object.position, { x: at.x, y: at.y, z: z + lift }, 0.12);
      },
      move: (p) => {
        if (!object.userData.held) return;
        this.tw.stop(object.position);
        const at = p.at(z + lift);
        object.position.set(at.x, at.y, z + lift);
        move?.(object, p);
      },
      up: (p) => {
        if (!object.userData.held) return;
        object.userData.held = false;
        end?.(object, p);
      },
    });
  }

  tick(fn) {
    this.ticks.push(fn);
  }

  frame(box) {
    this.stage.frame(box);
  }

  get edges() {
    return this.stage.edges(0);
  }

  /** Taller than wide? Games use it to stack things instead of lining them up. */
  get portrait() {
    return this.stage.width < this.stage.height;
  }

  get world() {
    return this.stage.world;
  }

  background(top, bottom) {
    this.stage.setBackground(top, bottom);
  }

  /** The floor at height y. In a rendered world it only shows the shadows. */
  ground(colour, y = 0, radius = 40) {
    const { world } = this.stage;
    if (!world.name) {
      const disc = new THREE.CylinderGeometry(radius, radius, 0.4, 64);
      const g = mesh(disc, toy(colour, { rough: 0.9, rim: 0 }));
      g.castShadow = false;
      return this.add(g, 0, y - 0.2, 0);
    }
    world.floor = y;
    const shadows = new THREE.ShadowMaterial({
      color: this.stage.shadowColour,
      opacity: this.stage.shadowDark,
      depthWrite: false,
    });
    const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2), shadows);
    g.receiveShadow = true;
    g.renderOrder = -500;
    return this.add(g, 0, y, 0);
  }

  /** A second floor that only shows shadows, for things that stand further back. */
  shade(y, z, width = 40, deep = 3) {
    const g = new THREE.Mesh(
      new THREE.PlaneGeometry(width, deep).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({
        color: this.stage.shadowColour,
        opacity: this.stage.shadowDark,
        depthWrite: false,
      }),
    );
    g.receiveShadow = true;
    g.renderOrder = -500;
    return this.add(g, 0, y, z);
  }

  /** Big friendly celebration after each round. */
  async win(words, { calm = false } = {}) {
    this.wins++;
    if (calm) {
      this.sfx.chime();
      this.say(words);
      return Promise.all([this.tw.wait(4), this.visitors]);
    }
    this.sfx.tada();
    if (this.wins % 3 === 0) this.sfx.yay();
    this.say(words ?? PRAISE[Math.floor(Math.random() * PRAISE.length)]);
    this.fx.party(this.edges);
    this.onWin?.();
    await Promise.all([this.tw.wait(2.1), this.visitors]);
  }

  update(dt) {
    this.time += dt;
    this.tw.update(dt);
    for (const p of this.people) p.animate(dt);
    for (const fn of this.ticks) fn(dt, this.time);
    this.input.idle += dt;
    this.hintHand.update(dt, this.input.idle > HINT_AFTER ? this.hint?.() : null);
  }

  dispose() {
    this.left = true;
    this.tw.clear();
    this.input.clear();
    this.fx.clear();
    this.hintHand.hide();
    this.stage.setLight(1);
    this.root.removeFromParent();
    this.root.traverse((o) => {
      if (!o.geometry?.userData.shared) o.geometry?.dispose();
      if (o.isInstancedMesh) o.dispose();
      if (o.isSkinnedMesh) o.skeleton.dispose();
      if (o.material && !o.material.userData.shared) {
        if (!o.material.map?.userData?.shared) o.material.map?.dispose();
        o.material.dispose();
      }
    });
  }
}
