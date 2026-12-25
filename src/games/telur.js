// Squeeze the hen, collect the eggs, meet the chicks.
import * as THREE from 'three';
import { makeAnimal } from '../kit/animals.js';
import { animalSound } from '../core/sfx.js';
import { group, lathe, sculpt } from '../kit/shapes.js';
import { glossy, toy } from '../kit/materials.js';
import { prop } from '../kit/nature.js';

const eggShape = (colour) =>
  lathe(
    [
      [0, -0.46],
      [0.28, -0.4],
      [0.42, -0.1],
      [0.34, 0.24],
      [0.16, 0.46],
      [0, 0.52],
    ],
    glossy(colour, { rough: 0.3 }),
  );

/** Half an egg shell with a zig-zag edge. */
const shell = (colour, top) =>
  sculpt(
    (d) => {
      const edge = 0.05 + 0.13 * Math.abs(((Math.atan2(d.x, d.z) * 7) / Math.PI) % 1);
      const keep = top ? d.y > edge : d.y < edge;
      const r = 0.44 * (d.y > 0 ? 1 + d.y * 0.16 : 1);
      return keep ? r : r * 0.02;
    },
    toy(colour, { side: THREE.DoubleSide }),
    64,
  );

function nest(r = 1) {
  const g = prop('nest');
  g.scale.setScalar(r);
  return g;
}

const COLOURS = ['#ffd84d', '#ffb3c8', '#a9dcff'];

export default {
  id: 'telur',
  title: 'Telur ayam',
  say: 'Pencet ayamnya!',
  place: 'farm',
  sky: ['#4c9fe8', '#c5e9ff'],
  mat: '#7cc0f7',
  tune: 'macdonald',
  icon() {
    const a = makeAnimal('ayam');
    a.position.y = 0.2;
    return group(a, nest(0.8));
  },

  start(play) {
    play.frame({ w: 6.8, h: 8.6, y: 0.4 });
    play.ground('#a7dd8d', -2.8);
    if (play.portrait) play.world.horizon = 0.66; // keeps the fence behind the nest
    const hen = play.add(makeAnimal('ayam'), 0, -0.55, -0.6);
    hen.scale.setScalar(1.75);
    play.add(nest(1.35), 0, -0.75, -0.6);
    play.add(prop('stump'), 0, -2.8, -0.6);

    let eggs = [];
    let squeezes = 0;
    let laying = false;

    const squeeze = async () => {
      if (laying || eggs.length >= 3) return play.squash(hen, 0.1);
      squeezes++;
      play.squash(hen, 0.2);
      hen.shutEyes = true;
      play.tw.wait(0.35).then(() => (hen.shutEyes = false));
      if (squeezes % 2) return play.sfx.squeak();
      laying = true;
      animalSound.ayam();
      const i = eggs.length;
      const colour = COLOURS[i];
      const e = play.add(group(eggShape(colour)), 0, -0.6, 0.6);
      e.userData = { colour, taps: 0 };
      eggs.push(e);
      play.sfx.pop(0.7);
      const x = (i - 1) * 1.95;
      play.popIn(e, 0, 1.2);
      play.tw.to(e.rotation, { z: -x * 3 }, 0.9, 'out');
      play.tw.to(e.position, { x }, 0.9, 'linear');
      await play.tw.to(e.position, { y: -2.2, z: 1.7 }, 0.9, 'outBounce');
      play.tw.to(e.rotation, { z: 0 }, 0.2);
      laying = false;
      play.on(e, { slop: 26, priority: 1, tap: () => crack(e) });
    };

    const crack = async (e) => {
      if (e.userData.open) return;
      e.userData.taps++;
      play.sfx.crack();
      play.squash(e, 0.12);
      play.tw.to(e.rotation, { z: 0.2 }, 0.3, 'yoyo');
      if (e.userData.taps < 2) return;
      e.userData.open = true;
      play.input.off(e);
      e.children[0].visible = false;
      const top = shell(e.userData.colour, true);
      const bottom = shell(e.userData.colour, false);
      const chick = makeAnimal('anakAyam');
      e.add(top, bottom, chick);
      play.people.push(chick);
      chick.position.y = -0.35;
      chick.scale.setScalar(0.72);
      play.tw.to(top.position, { y: 1.6, x: 0.5 }, 0.5, 'out').then(() => play.tw.scale(top, 0.001, 0.2));
      play.tw.to(top.rotation, { z: -1.6 }, 0.6);
      play.fx.burst(e.position, { count: 10, speed: 3, size: 0.2 });
      await play.tw.to(chick.position, { y: -0.02 }, 0.5, 'outBack');
      animalSound.anakAyam();
      if (eggs.length === 3 && eggs.every((x) => x.userData.open)) {
        await play.tw.wait(0.4);
        eggs.forEach((x, i) =>
          play.tw.to(x.position, { y: x.position.y + 0.6 }, 0.5, 'yoyo', { delay: i * 0.12 }),
        );
        await play.win('Halo, anak ayam!');
        eggs.forEach((x) => play.remove(x));
        eggs = [];
      }
    };

    play.on(hen, { slop: 20, tap: squeeze });
    play.hint = () => {
      if (laying) return null;
      if (eggs.length < 3) return { type: 'tap', at: { x: 0, y: 1.2, z: 1 } };
      const e = eggs.find((x) => !x.userData.open);
      return e && { type: 'tap', at: e };
    };
  },
};
