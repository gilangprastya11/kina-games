// Shape sorter: every shape has its own hole.
import * as THREE from 'three';
import { ball, box, group, puffy, ring, heartShape, roundedPolygon, starShape } from '../kit/shapes.js';
import { glossy, toy } from '../kit/materials.js';

const circle = () => {
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.72, 0, Math.PI * 2);
  return s;
};
const SHAPES = {
  lingkaran: { name: 'Lingkaran', make: circle, colour: '#f2547d' },
  kotak: {
    name: 'Kotak',
    make: () =>
      roundedPolygon(
        [
          [-0.66, -0.66],
          [0.66, -0.66],
          [0.66, 0.66],
          [-0.66, 0.66],
        ],
        0.16,
      ),
    colour: '#3fa9f5',
  },
  segitiga: {
    name: 'Segitiga',
    make: () =>
      roundedPolygon(
        [
          [0, 0.8],
          [-0.82, -0.6],
          [0.82, -0.6],
        ],
        0.16,
      ),
    colour: '#ffb52e',
  },
  bintang: { name: 'Bintang', make: () => starShape(0.92, 0.55), colour: '#9b6ff0' },
  hati: { name: 'Hati', make: () => heartShape(1.55), colour: '#ff6f61' },
  belahKetupat: {
    name: 'Belah ketupat',
    make: () =>
      roundedPolygon(
        [
          [0, 0.92],
          [-0.7, 0],
          [0, -0.92],
          [0.7, 0],
        ],
        0.14,
      ),
    colour: '#5cc46a',
  },
};

function piece(kind) {
  const { make, colour } = SHAPES[kind];
  const g = group(puffy(make(), 0.3, glossy(colour, { rough: 0.28 }), 0, 0, 0, 0.09));
  const z = 0.26;
  for (const s of [-1, 1])
    g.add(
      ball(0.085, glossy('#24161a'), s * 0.19, 0.02, z),
      ball(0.028, toy('#ffffff', { emissive: '#ffffff' }), s * 0.19 + 0.025, 0.055, z + 0.07),
    );
  const smile = ring(0.1, 0.022, '#5a1f35', 0, -0.12, z, Math.PI);
  smile.rotation.z = Math.PI;
  g.add(smile);
  return g;
}

export default {
  id: 'bentuk',
  title: 'Cocokkan bentuk',
  say: 'Masukkan ke rumahnya!',
  place: 'nursery',
  sky: ['#ffe08a', '#fff7dc'],
  mat: '#ffe59a',
  tune: 'twinkle',
  icon() {
    const a = piece('kotak');
    a.position.set(-0.75, -0.4, 0);
    const b = piece('segitiga');
    b.position.set(0.8, -0.35, 0);
    const c = piece('lingkaran');
    c.position.set(0.05, 0.85, 0.1);
    return group(a, b, c);
  },

  start(play) {
    play.frame({ w: 7.2, h: 9.6, y: 0 });
    let round = 0;
    let pairs = [];
    let board;

    const next = () => {
      const count = round < 1 ? 2 : round < 3 ? 3 : 4;
      const kinds = Object.keys(SHAPES)
        .sort(() => Math.random() - 0.5)
        .slice(0, count);
      round++;
      const spots =
        count === 4
          ? [
              [-1.35, 1.05],
              [1.35, 1.05],
              [-1.35, -1.05],
              [1.35, -1.05],
            ]
          : kinds.map((_, i) => [(i - (count - 1) / 2) * 2.25, 0]);
      const tall = count === 4 ? 4.6 : 2.7;
      board = play.add(box(6.9, tall, 0.5, toy('#dba26a', { rough: 0.75 }), 0, 0, 0, 0.24), 0, 1.7, -0.5);
      play.popIn(board, 0, 1);
      const order = kinds.map((_, i) => i).sort(() => Math.random() - 0.5);
      pairs = kinds.map((kind, i) => {
        const [x, y] = spots[i];
        const hole = play.add(
          puffy(SHAPES[kind].make(), 0.04, toy('#8a5a32', { rough: 1, rim: 0 }), 0, 0, 0, 0.09),
          x,
          1.7 + y,
          -0.2,
        );
        hole.scale.setScalar(1.12);
        hole.castShadow = false;
        const p = piece(kind);
        const home = {
          x: (order[i] - (count - 1) / 2) * Math.min(2.2, 6.6 / count),
          y: -2.9 - (count === 4 && order[i] % 2 ? 0.55 : 0),
          z: 0.5,
        };
        play.add(p, home.x, home.y, home.z);
        play.popIn(p, 0.2 + i * 0.1, 1);
        const pair = { kind, hole, p, home, done: false };
        play.draggable(p, {
          z: 0.5,
          lift: 0.8,
          start: () => {
            play.say(SHAPES[kind].name);
            play.sfx.pop(1.2);
          },
          move: () => fit(pair, 0.55),
          end: () => fit(pair, 1.15) || back(pair),
        });
        return pair;
      });
    };

    const back = ({ p, home }) => {
      play.sfx.boing();
      play.tw.to(p.position, { ...home }, 0.45, 'outBack');
    };

    const fit = (pair, reach) => {
      const { p, hole } = pair;
      if (pair.done) return true;
      if (Math.hypot(p.position.x - hole.position.x, p.position.y - hole.position.y) > reach) return false;
      pair.done = true;
      p.userData.held = false;
      play.input.off(p);
      play.sfx.good();
      play.tw
        .to(p.position, { x: hole.position.x, y: hole.position.y, z: 0 }, 0.25, 'outBack')
        .then(() => play.squash(p, 0.2));
      play.fx.burst({ x: hole.position.x, y: hole.position.y, z: 1 }, { count: 9, speed: 3, size: 0.22 });
      if (pairs.every((x) => x.done)) finish();
      return true;
    };

    const finish = async () => {
      await play.tw.wait(0.6);
      pairs.forEach(({ p }, i) =>
        play.tw.to(p.rotation, { z: Math.PI * 2 }, 0.8, 'inOut', { delay: i * 0.1 }),
      );
      await play.win();
      pairs.forEach(({ p, hole }) => (play.remove(p), play.remove(hole, 0.1)));
      await play.remove(board);
      next();
    };

    next();
    play.hint = () => {
      const x = pairs.find((o) => !o.done);
      return x && { type: 'drag', at: x.p, to: x.hole };
    };
  },
};
