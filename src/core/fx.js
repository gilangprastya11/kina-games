// Confetti, stars, hearts, bubbles of colour. One instanced mesh per shape,
// so a big celebration costs only a few draw calls.
import * as THREE from 'three';
import { heartShape, starShape, noteShape } from '../kit/shapes.js';

const CAPACITY = 180;
export const PARTY = ['#ff5d8f', '#ffc93c', '#4fc3f7', '#7ed957', '#b388ff', '#ff8a4c'];

const flat = (shape) =>
  new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false, curveSegments: 8 }).center();

const builders = {
  strip: () => new THREE.BoxGeometry(0.35, 1, 0.08),
  ball: () => new THREE.SphereGeometry(0.5, 12, 8),
  star: () => flat(starShape(0.6)),
  heart: () => flat(heartShape(1)),
  note: () => flat(noteShape()),
};

const m = new THREE.Matrix4();
const colour = new THREE.Color();

class Pool {
  constructor(scene, build) {
    const material = new THREE.MeshStandardMaterial({ roughness: 0.45, side: THREE.DoubleSide });
    this.mesh = new THREE.InstancedMesh(build(), material, CAPACITY);
    this.mesh.frustumCulled = false;
    this.items = Array.from({ length: CAPACITY }, () => ({ life: 0 }));
    this.next = 0;
    m.makeScale(0, 0, 0);
    for (let i = 0; i < CAPACITY; i++) {
      this.mesh.setMatrixAt(i, m);
      this.mesh.setColorAt(i, colour.set('#fff'));
    }
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  emit(item) {
    const i = this.next;
    this.next = (i + 1) % CAPACITY;
    this.items[i] = item;
    this.mesh.setColorAt(i, colour.set(item.colour));
    this.mesh.instanceColor.needsUpdate = true;
    this.mesh.visible = true;
  }

  /** Also shrink every piece to nothing, or it would reappear with the next burst. */
  clear() {
    m.makeScale(0, 0, 0);
    this.items.forEach((p, i) => {
      p.life = 0;
      this.mesh.setMatrixAt(i, m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = false;
  }

  update(dt) {
    if (!this.mesh.visible) return;
    let alive = false;
    this.items.forEach((p, i) => {
      if (p.life <= 0) return;
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.vel.multiplyScalar(1 - p.drag * dt);
      p.pos.addScaledVector(p.vel, dt);
      p.rot.x += p.spin.x * dt;
      p.rot.y += p.spin.y * dt;
      p.rot.z += p.spin.z * dt;
      const fade = Math.max(0, Math.min(1, p.life / (p.total * 0.35)));
      q.setFromEuler(p.rot);
      m.compose(p.pos, q, scale.setScalar(p.size * fade));
      this.mesh.setMatrixAt(i, m);
      alive ||= p.life > 0;
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = alive;
  }
}

const q = new THREE.Quaternion();
const scale = new THREE.Vector3();
const rnd = (a, b) => a + Math.random() * (b - a);

export class Fx {
  constructor(scene) {
    this.scene = scene;
    this.pools = {};
  }

  burst(pos, options = {}) {
    const {
      shape = 'star',
      count = 12,
      colours = PARTY,
      speed = 3,
      size = 0.16,
      gravity = 5,
      drag = 1.2,
      life = 1,
      up = 1,
      flat: facing = false,
    } = options;
    const pool = (this.pools[shape] ??= new Pool(this.scene, builders[shape]));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = rnd(0.3, 1) * speed;
      const total = life * rnd(0.7, 1.3);
      const spin = facing ? 0 : 6;
      pool.emit({
        pos: new THREE.Vector3(pos.x, pos.y, pos.z ?? 0),
        vel: new THREE.Vector3(Math.cos(a) * v, Math.sin(a) * v + up, rnd(0, 0.6) * speed),
        rot: new THREE.Euler(0, 0, rnd(-0.6, 0.6)),
        spin: new THREE.Vector3(rnd(-spin, spin), rnd(-spin, spin), rnd(-2, 2)),
        colour: colours[Math.floor(Math.random() * colours.length)],
        size: size * rnd(0.6, 1.3),
        gravity,
        drag,
        total,
        life: total,
      });
    }
  }

  /** Confetti across the whole visible area. */
  party(edges) {
    const width = edges.right - edges.left;
    const s = width * 0.022;
    for (let i = 0; i < 5; i++) {
      const pos = { x: edges.left + width * (0.1 + i * 0.2), y: edges.top * 0.6 + edges.bottom * 0.4, z: 1 };
      this.burst(pos, {
        shape: 'strip',
        count: 16,
        speed: width * 0.55,
        size: s,
        gravity: width * 0.5,
        life: 1.7,
        up: width * 0.25,
      });
    }
    // Big stars from both sides, so nobody's happy face is hidden.
    for (const side of [0.14, 0.86]) {
      const pos = { x: edges.left + width * side, y: edges.top * 0.45 + edges.bottom * 0.55, z: 1.2 };
      this.burst(pos, { count: 9, speed: width * 0.28, size: s * 1.9, gravity: width * 0.2, life: 1.6 });
    }
  }

  clear() {
    for (const p of Object.values(this.pools)) {
      p.clear();
    }
  }

  update(dt) {
    for (const p of Object.values(this.pools)) p.update(dt);
  }
}
