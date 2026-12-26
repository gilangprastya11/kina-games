// Stack the blocks as high as you can, counting along. Then push: everything falls!
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { glossy } from '../kit/materials.js';
import { prop } from '../kit/nature.js';
import { group, puffy, ball, heartShape, starShape } from '../kit/shapes.js';
import { NUMBERS } from '../parent/phrases.js';

const COLOURS = ['#ff5f6d', '#ffb52e', '#4aa3ff', '#58c96b', '#a578f2', '#ff8fc0'];
const SIZE = 1.0;
const FLOOR = -3.3;
const GRAVITY = 16;

const flowerShape = () => {
  const s = new THREE.Shape();
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r = 0.27 + 0.07 * Math.cos(a * 5);
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return s;
};
const moonShape = () => {
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.32, 0.9, Math.PI * 2 - 0.35, false);
  s.absarc(0.13, 0.06, 0.26, -0.72, 1.2, true);
  return s;
};
const PICTURES = [
  (m) => puffy(starShape(0.34, 0.52), 0.05, m, 0, -0.02, 0, 0.05),
  (m) => puffy(heartShape(0.62), 0.05, m, 0, 0.03, 0, 0.05),
  (m) => ball(0.27, m),
  (m) => puffy(flowerShape(), 0.05, m, 0, 0, 0, 0.05),
  (m) => puffy(moonShape(), 0.05, m, 0, 0, 0, 0.05),
  (m) => puffy(starShape(0.34, 0.75, 8), 0.05, m, 0, 0, 0, 0.05),
];

function makeBlock(i) {
  const block = prop('cube', COLOURS[i]);
  for (const side of [-1, 1]) {
    const picture = PICTURES[i](glossy('#fff8e6'));
    picture.position.z = side * 0.58;
    picture.scale.z *= 0.5;
    block.add(picture);
  }
  block.scale.setScalar(SIZE / 1.3);
  return block;
}

// Where the blocks wait: in a row on both sides of the tower, none behind another.
const HOMES = [
  [-3.15, 0.1],
  [3.15, 0.1],
  [-2.12, 0.25],
  [2.12, 0.25],
  [-1.1, 0.4],
  [1.1, 0.4],
];

export default {
  id: 'balok',
  title: 'Susun balok',
  say: 'Ayo susun baloknya!',
  place: 'nursery',
  sky: ['#ffd9a8', '#fff3dc'],
  mat: '#ffd08a',
  tune: 'joy',
  icon() {
    const blocks = [0, 2, 1].map((i, n) => {
      const b = makeBlock(i);
      b.position.set([-0.55, 0.55, 0.02][n], [-0.5, -0.5, 0.52][n], 0);
      b.rotation.set(0, [0.25, -0.2, 0.1][n], [0, 0, -0.08][n]);
      return b;
    });
    return group(...blocks);
  },

  start(play) {
    play.frame({ w: 7.4, h: 9.4, y: 0.35, tilt: 0.08 });
    play.ground('', FLOOR);
    const kina = play.add(member('kina'), -2.1, FLOOR, -1.6);
    const ayah = play.add(member('ayah'), 2.1, FLOOR, -1.6);
    kina.rotation.y = 0.25;
    ayah.rotation.y = -0.25;

    const blocks = COLOURS.map((_, i) => {
      const b = makeBlock(i);
      const [x, z] = HOMES[i];
      b.userData.home = { x, y: FLOOR + SIZE / 2, z };
      b.userData.turn = Math.sin(i * 5) * 0.12;
      play.add(b, x, FLOOR + SIZE / 2, z);
      b.rotation.y = b.userData.turn;
      play.popIn(b, i * 0.08, SIZE / 1.3);
      return b;
    });
    let tower = [];
    let falling = false;
    let flying = 0; // so long the falling blocks do not touch each other
    let full = false; // ready to be pushed over

    const top = () => FLOOR + SIZE * (tower.length + 0.5);

    const pickUp = (b) =>
      play.draggable(b, {
        z: 0.6,
        lift: 0.9,
        start: () => {
          play.sfx.pop(1.2);
          play.tw.to(b.rotation, { y: 0 }, 0.2);
        },
        // Near the tower it jumps on by itself; let go further away, it goes home.
        move: () => Math.abs(b.position.x) < 0.5 && b.position.y > top() - 0.5 && put(b),
        end: () => (Math.abs(b.position.x) < 1.35 ? put(b) : goHome(b)),
      });

    const goHome = (b) => {
      play.sfx.boing();
      play.tw.to(b.rotation, { x: 0, y: b.userData.turn, z: 0 }, 0.45);
      return play.tw.to(b.position, { ...b.userData.home }, 0.45, 'outBack');
    };

    const put = async (b) => {
      if (tower.includes(b)) return;
      b.userData.held = false;
      play.input.off(b);
      const y = top();
      tower.push(b);
      const n = tower.length;
      b.userData.x = Math.sin(n * 2.6) * 0.07;
      play.tw.to(b.rotation, { x: 0, y: Math.sin(n * 4) * 0.08, z: 0 }, 0.2);
      const said = play.say(NUMBERS[n - 1], { after: n > 1 });
      play.tw.to(b.position, { x: b.userData.x, z: 0 }, 0.18);
      await play.tw.to(b.position, { y }, 0.25, 'in');
      play.sfx.drop();
      play.squash(b, 0.1);
      play.fx.burst({ x: 0, y, z: 1 }, { count: 7, speed: 3, size: 0.2 });
      if (n < blocks.length) return;
      await said;
      for (const p of [kina, ayah]) p.setMood('happy');
      play.say('Tinggi sekali! Dorong!');
      full = true;
    };

    const push = async (way) => {
      if (!full || falling) return;
      full = false;
      falling = true;
      flying = 0.6;
      play.sfx.whoosh();
      play.sfx.tumble();
      tower.forEach((b, i) => {
        b.userData.down = false;
        b.userData.v = new THREE.Vector3(way * (0.4 + i * 0.85), 0.4 + i * 0.25, 0.7 + Math.sin(i * 3) * 1.6);
        b.userData.spin = new THREE.Vector3(Math.sin(i * 7) * 2, Math.sin(i * 5) * 2, -way * (1 + i * 0.5));
      });
      kina.state.waving = true;
      await play.tw.wait(0.7);
      play.sfx.giggle();
      await play.win('Gubrak! Seru sekali!');
      falling = false;
      kina.state.waving = false;
      for (const p of [kina, ayah]) p.relax();
      const old = tower;
      tower = [];
      await Promise.all(old.map((b, i) => play.tw.wait(i * 0.07).then(() => goHome(b))));
      blocks.forEach(pickUp);
    };

    /** A block in the air: it falls and bounces a little. On something, it lies down flat. */
    const fall = (b, dt) => {
      const { v, spin } = b.userData;
      v.y -= GRAVITY * dt;
      b.position.addScaledVector(v, dt);
      for (const axis of ['x', 'y', 'z']) b.rotation[axis] += spin[axis] * dt;
      const wall = Math.min(play.edges.right, 4) - SIZE / 2;
      if (Math.abs(b.position.x) > wall) {
        b.position.x = Math.sign(b.position.x) * wall;
        v.x *= -0.4;
      }
      b.position.z = Math.max(-0.4, Math.min(2.4, b.position.z));
      if (b.position.y < FLOOR + SIZE / 2) land(b, FLOOR + SIZE / 2);
      if (b.userData.down) {
        for (const axis of ['x', 'z']) {
          const flat = Math.round(b.rotation[axis] / (Math.PI / 2)) * (Math.PI / 2);
          b.rotation[axis] += (flat - b.rotation[axis]) * Math.min(1, dt * 12);
        }
      }
    };

    const land = (b, y) => {
      const { v, spin } = b.userData;
      b.position.y = y;
      v.set(v.x * 0.6, Math.abs(v.y) > 1.5 ? Math.abs(v.y) * 0.3 : 0, v.z * 0.6);
      spin.multiplyScalar(0.4);
      b.userData.down = true;
    };

    /** Two blocks never share a place: the upper one lies on top, or both slide apart. */
    const separate = (a, b) => {
      const gap = b.position.clone().sub(a.position);
      const inside = (axis) => SIZE * 1.04 - Math.abs(gap[axis]);
      if (['x', 'y', 'z'].some((axis) => inside(axis) <= 0)) return;
      const steady = Math.max(Math.abs(gap.x), Math.abs(gap.z)) < SIZE * 0.45;
      if (Math.abs(gap.y) > SIZE * 0.7 && steady) {
        const [low, high] = gap.y > 0 ? [a, b] : [b, a];
        if (high.userData.v.y < 0) land(high, low.position.y + SIZE);
        return;
      }
      const axis = inside('x') < inside('z') ? 'x' : 'z';
      const step = ((Math.sign(gap[axis]) || 1) * inside(axis)) / 2;
      a.position[axis] -= step * 0.5;
      b.position[axis] += step * 0.5;
    };

    let from = null;
    play.any({
      down: (p) => (from = p.at(0)),
      move: (p) => {
        const at = p.at(0);
        if (full && from && Math.abs(at.x - from.x) > 0.5) push(Math.sign(at.x - from.x));
      },
      up: (p) => {
        // A tap on one side of the tower pushes it to the other side.
        if (full && from && Math.abs(from.x) < 1.6) push(from.x > 0 ? -1 : 1);
        from = null;
      },
    });
    play.tick((dt, t) => {
      if (falling) {
        tower.forEach((b) => fall(b, dt));
        flying -= dt;
        if (flying < 0) tower.forEach((a, i) => tower.slice(i + 1).forEach((b) => separate(a, b)));
      } else if (full)
        tower.forEach((b, i) => {
          b.position.x = b.userData.x + Math.sin(t * 2.4) * i * i * 0.008;
          b.rotation.z = -Math.sin(t * 2.4) * i * 0.01;
        });
      for (const p of [kina, ayah]) p.lookAtPoint(p === kina ? 0.25 : -0.25, tower.length * 0.05 - 0.1);
    });
    blocks.forEach(pickUp);
    play.hint = () => {
      if (full) return { type: 'drag', at: { x: -1.4, y: 1.2, z: 0 }, to: { x: 0.9, y: 1.2, z: 0 } };
      const b = !falling && blocks.find((x) => !tower.includes(x) && play.input.targets.has(x));
      return b && { type: 'drag', at: b, to: { x: 0, y: top() + 0.2, z: 1.5 } };
    };
  },
};
