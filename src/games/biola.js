// Play the violin and the dry hill turns into a garden.
import { TUNES } from '../core/music.js';
import { bow } from '../core/sfx.js';
import { group } from '../kit/shapes.js';
import { flower, tree, prop } from '../kit/nature.js';
import { violinBow } from '../kit/violin-bow.js';

const violin = () => prop('violin');
const LEAN = -0.6; // how far the violin leans to the side

export default {
  id: 'biola',
  title: 'Taman musik',
  say: 'Gesek biolanya!',
  place: 'sunset',
  sky: ['#ffcf94', '#ffeccb'],
  mat: '#ffc37a',
  tune: null,
  icon() {
    const v = violin();
    v.rotation.z = -0.55;
    return group(v);
  },

  start(play) {
    play.frame({ w: 7, h: 9, y: 0.6 });
    // The dry field slowly turns into the green meadow.
    play.world.prepare('meadow');
    const FLOOR = -3.3;
    play.ground('', FLOOR);

    const v = play.add(violin(), 0, 0.9, 1);
    v.rotation.z = LEAN;
    v.scale.setScalar(1.15);
    const stick = violinBow(play, LEAN);

    const tunes = ['twinkle', 'jacques', 'joy'];
    const GOAL = 20;
    let round = 0;
    let notes = 0;
    let travelled = 0;
    let garden = [];
    const spring = { k: 0 };
    let locked = false;

    const grow = () => {
      play.tw.to(spring, { k: Math.min(1, notes / GOAL) }, 0.8, 'inOut', {
        onUpdate: () => (play.world.blend = spring.k),
      });
      const big = notes % 6 === 0;
      const p = big
        ? tree(0.85 + Math.random() * 0.3)
        : flower(['#ff7fb0', '#ffffff', '#ffb52e', '#b98af5'][notes % 4], undefined, 0.55);
      const x = Math.sin(notes * 2.4) * 2.9;
      const front = !big && notes % 2;
      const z = front ? 1.6 : big ? -2.6 : 0.2;
      play.add(p, x, FLOOR, z);
      play.popIn(p, 0, p.scale.x);
      garden.push(p);
    };

    const note = async () => {
      const tune = TUNES[tunes[round % tunes.length]];
      bow(tune[notes % tune.length].midi + 12);
      notes++;
      play.fx.burst(
        { x: 0.9, y: 2.4, z: 2 },
        {
          shape: 'note',
          count: 2,
          speed: 1.6,
          up: 2.2,
          size: 0.5,
          gravity: -1,
          life: 1.5,
          flat: true,
          colours: ['#27305f', '#f2547d', '#3fa9f5'],
        },
      );
      grow();
      if (notes < GOAL || locked) return;
      locked = true;
      await play.win('Tamannya cantik!');
      garden.forEach((g) => play.remove(g, 0.5));
      garden = [];
      notes = 0;
      round++;
      await play.tw.wait(0.6);
      await play.tw.to(spring, { k: 0 }, 1.2, 'inOut', {
        onUpdate: () => (play.world.blend = spring.k),
      });
      locked = false;
    };

    stick.onMove = (distance) => {
      if (locked) return;
      travelled += distance;
      if (travelled <= 0.85) return;
      travelled = 0;
      note();
    };
    play.hint = () => !locked && stick.hint();
  },
};
