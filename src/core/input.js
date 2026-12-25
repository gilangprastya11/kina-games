// Touch input made for very small hands: several fingers at once, big
// forgiving hit areas, and no need to hit an object exactly.
import * as THREE from 'three';

const SLOP = 46; // extra pixels around every object that still count as a hit

const box = new THREE.Box3();
const sphere = new THREE.Sphere();
const centre = new THREE.Vector3();

export class Input {
  constructor(stage) {
    this.stage = stage;
    this.pointers = new Map();
    this.clear();
    const el = stage.canvas;
    el.addEventListener('pointerdown', (e) => this.down(e));
    window.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('pointercancel', (e) => this.up(e));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  clear() {
    this.targets = new Map();
    this.anywhere = [];
    this.pointers.clear();
    this.idle = 0;
  }

  /**
   * Make an object touchable.
   * handlers: { down, move, up, tap, r, slop, priority }
   * `r` is an optional hit radius in world units.
   */
  on(object, handlers) {
    this.targets.set(object, handlers);
  }

  off(object) {
    this.targets.delete(object);
  }

  /** Listen to every finger, whatever it touches. */
  any(handlers) {
    this.anywhere.push(handlers);
  }

  point(e) {
    const { width, height } = this.stage;
    const nx = (e.clientX / width) * 2 - 1;
    const ny = 1 - (e.clientY / height) * 2;
    return {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      at: (z = 0) => this.stage.toWorld(nx, ny, z),
    };
  }

  pick(p) {
    let best = null;
    let bestScore = Infinity;
    for (const [object, h] of this.targets) {
      if (!object.visible || !object.parent) continue;
      if (h.r) object.getWorldPosition(centre);
      else {
        box.setFromObject(object).getBoundingSphere(sphere);
        centre.copy(sphere.center);
      }
      const radius = (h.r ?? sphere.radius * 0.8) * this.stage.pixelsPerUnit(centre);
      const s = this.stage.toScreen(centre);
      const distance = Math.hypot(s.x - p.x, s.y - p.y);
      if (distance > radius + (h.slop ?? SLOP)) continue;
      const score = distance / (radius + 20) - (h.priority ?? 0) * 10;
      if (score < bestScore) {
        bestScore = score;
        best = object;
      }
    }
    return best;
  }

  down(e) {
    e.preventDefault();
    this.idle = 0;
    this.onFirstTouch?.();
    const p = this.point(e);
    const object = this.pick(p);
    this.pointers.set(e.pointerId, { object, handlers: this.targets.get(object) });
    const h = this.targets.get(object);
    h?.tap?.(p, object);
    h?.down?.(p, object);
    for (const a of this.anywhere) a.down?.(p, object);
  }

  move(e) {
    const held = this.pointers.get(e.pointerId);
    if (!held) return;
    this.idle = 0;
    const p = this.point(e);
    held.handlers?.move?.(p, held.object);
    for (const a of this.anywhere) a.move?.(p, held.object);
  }

  up(e) {
    const held = this.pointers.get(e.pointerId);
    if (!held) return;
    this.pointers.delete(e.pointerId);
    const p = this.point(e);
    held.handlers?.up?.(p, held.object);
    for (const a of this.anywhere) a.up?.(p, held.object);
  }
}
