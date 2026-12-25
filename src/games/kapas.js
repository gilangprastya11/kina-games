// Dandelions: stroke them and the seeds fly away with a little melody.
import * as THREE from 'three';
import { bell } from '../core/sfx.js';
import { ball, group, rope } from '../kit/shapes.js';
import { toy } from '../kit/materials.js';
import { prop } from '../kit/nature.js';

const SCALE = [72, 74, 76, 79, 81, 84, 86, 88];
const COLOURS = ['#ffffff', '#ffe9f1', '#fff6d8'];

const seed = (colour) => prop('seed', colour);

function dandelion(count, colour) {
  const head = group(ball(0.24, toy('#a87a42', { rough: 0.95 })));
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 1.75;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    const d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const s = seed(colour);
    s.position.copy(d).multiplyScalar(0.28);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    s.scale.setScalar(2.05);
    head.add(s);
    seeds.push(s);
  }
  return Object.assign(group(head), { head, seeds });
}

export default {
  id: 'kapas',
  title: 'Bunga kapas',
  say: 'Usap bunganya!',
  place: 'sunset',
  sky: ['#63c9b8', '#dff7e4'],
  mat: '#9fe3c9',
  tune: null,
  icon: () => dandelion(30, '#ffffff'),

  start(play) {
    play.frame({ w: 7, h: 9, y: 1 });
    play.ground('', -2.6);
    let flowers = [];
    let seeds = [];
    let note = 0;
    let busy = false;

    const next = () => {
      flowers = [
        [-2.1, 0.7, 0],
        [0.1, 2.3, -0.4],
        [2.15, 0.9, 0.1],
      ].map(([x, y, z], i) => {
        const f = dandelion(26, COLOURS[i]);
        const stem = rope(
          [
            [0, 0, 0],
            [0.12, -1.4, 0],
            [0, -4.5, 0],
          ],
          0.07,
          '#3f9e5b',
        );
        f.add(stem);
        play.add(f, x, y, z);
        play.popIn(f, i * 0.12, 1);
        return f;
      });
      seeds = flowers.flatMap((f) => f.seeds);
      busy = false;
    };

    const world = new THREE.Vector3();
    const stroke = (p) => {
      let taken = 0;
      for (const s of [...seeds]) {
        s.getWorldPosition(world);
        const at = p.at(world.z);
        if (Math.hypot(world.x - at.x, world.y - at.y) > 0.85 || taken > 2) continue;
        taken++;
        fly(s);
      }
      if (!seeds.length && !busy) finish();
    };

    const fly = (s) => {
      seeds.splice(seeds.indexOf(s), 1);
      bell(SCALE[note++ % SCALE.length], { volume: 0.13, length: 0.6 });
      play.root.attach(s);
      const { x, y } = s.position;
      const away = x + (Math.random() - 0.3) * 5;
      play.tw.to(s.rotation, { z: (Math.random() - 0.5) * 4 }, 2.4);
      play.tw
        .to(s.position, { x: away, y: y + 3.5 + Math.random() * 3, z: 1.5 }, 2 + Math.random(), 'out')
        .then(() => play.remove(s, 0.3));
    };

    const finish = async () => {
      busy = true;
      await play.tw.wait(0.6);
      await play.win('Terbang semua!');
      flowers.forEach((f) => play.remove(f));
      await play.tw.wait(0.5);
      next();
    };

    play.any({ down: stroke, move: stroke });
    play.tick((dt, t) => flowers.forEach((f, i) => (f.rotation.z = Math.sin(t * 1.1 + i) * 0.05)));
    next();
    play.hint = () => seeds[0] && { type: 'tap', at: seeds[0] };
  },
};
