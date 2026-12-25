// Roll a donut through the sprinkles, then eat it.
import * as THREE from 'three';
import { bell } from '../core/sfx.js';
import { member } from '../characters/family.js';
import { group } from '../kit/shapes.js';
import { toy } from '../kit/materials.js';
import { prop } from '../kit/nature.js';
import { tableCloth } from '../kit/table.js';

const PEOPLE = ['kina', 'mamah', 'raline', 'ayah', 'nenek', 'bubu', 'akung', 'uti'];
const ICING = ['#ff7fb0', '#8a5236', '#7cc8f5', '#a6dc7c', '#fff4df', '#b48cf5'];
const COLOURS = ['#ffffff', '#ffd23f', '#4fc3f7', '#7ed957', '#ff5d8f', '#b388ff', '#ff8a4c'];
const FULL = 110; // sprinkles on a finished donut
const TRAY = { x: 0, y: -2.35, z: 2.2 };

/** Many little sugar sticks in one mesh. `place(i, object)` puts each one down. */
function sprinkles(count, place) {
  const m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.032, 0.11, 4, 8), toy('#ffffff'), count);
  const o = new THREE.Object3D();
  const colour = new THREE.Color();
  for (let i = 0; i < count; i++) {
    place(i, o);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, colour.set(COLOURS[i % COLOURS.length]));
  }
  m.castShadow = false;
  m.frustumCulled = false;
  return m;
}

const inTray = () =>
  sprinkles(420, (i, o) => {
    o.position.set((Math.random() - 0.5) * 4.9, -0.02 + Math.random() * 0.1, (Math.random() - 0.5) * 2.2);
    o.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI);
  });

/** Sprinkles sit on the icing; the first `count` of them are visible. */
const onDonut = () =>
  sprinkles(FULL, (i, o) => {
    const a = i * 2.39996;
    const across = (((i * 0.618) % 1) - 0.5) * 0.52;
    const r = 0.62 + across;
    o.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.04 + Math.sqrt(0.385 ** 2 - across ** 2));
    o.rotation.set(0, 0, i * 1.7);
  });

function donut(colour, count = 0) {
  const sugar = onDonut();
  sugar.count = count;
  const spin = group(prop('dough'), prop('icing', colour), sugar);
  return Object.assign(group(spin), { spin, sugar });
}

export default {
  id: 'donat',
  title: 'Hias donat',
  say: 'Gulingkan donatnya di meses!',
  place: 'kitchen',
  sky: ['#ffc7dc', '#fff0f5'],
  mat: '#ffc7dc',
  tune: 'joy',
  icon() {
    const d = donut(ICING[0], FULL);
    d.rotation.set(-0.25, 0.3, 0);
    return group(d);
  },

  start(play) {
    play.frame({ w: 7, h: 10, y: 0.7 });
    play.add(tableCloth());
    const tray = play.add(group(prop('tray'), inTray()), TRAY.x, TRAY.y, TRAY.z);
    tray.rotation.x = 0.72;
    tray.scale.set(0.98, 0.98, 1.15);
    let round = 0;
    let person, cake;
    let rolled = 0;
    let ready = false;
    let last = null;

    const next = () => {
      person = member(PEOPLE[round % PEOPLE.length]);
      const s = 1.35 / (person.spec.size ?? 1);
      person.scale.setScalar(s);
      play.add(person, 0, -person.head.position.y * s + 3.3, -0.9);
      play.popIn(person, 0, s);
      cake = play.add(donut(ICING[round % ICING.length]), -1.7, TRAY.y, 3);
      cake.rotation.x = -0.25;
      play.popIn(cake, 0.2, 1.05);
      round++;
      rolled = 0;
      play.draggable(cake, {
        z: 3,
        lift: 0.15,
        slop: 60,
        start: () => {
          last = null;
          play.sfx.tick();
        },
        move: roll,
      });
      ready = true;
    };

    const roll = (o) => {
      if (!ready) return;
      const { x, y } = o.position;
      if (last) {
        const way = Math.hypot(x - last.x, y - last.y);
        o.spin.rotation.z -= (x - last.x) * 0.95;
        const inside = Math.abs(x) < 3.1 && Math.abs(y - TRAY.y) < 1.5;
        if (inside) {
          const before = Math.floor(rolled / 8);
          rolled = Math.min(FULL, rolled + Math.min(way, 1.2) * 9);
          o.sugar.count = Math.floor(rolled);
          const now = Math.floor(rolled / 8);
          if (now > before) {
            bell(72 + (now % 8) * 2, { volume: 0.12, length: 0.4 });
            play.sfx.scrub();
            play.fx.burst(
              { x, y: y - 0.7, z: 3.4 },
              { shape: 'ball', count: 3, speed: 1.8, size: 0.08, gravity: 7 },
            );
          }
        }
      }
      last = { x, y };
      person.lookAtPoint(x * 0.12, -0.3);
      if (rolled >= FULL) serve();
    };

    const serve = async () => {
      ready = false;
      play.input.off(cake);
      cake.userData.held = false;
      play.sfx.good();
      play.say('Penuh meses! Nyam!');
      person.lookAtPoint(0, 0);
      person.setMood('open');
      const mouth = person.mouthPosition();
      play.tw.to(cake.spin.rotation, { z: cake.spin.rotation.z - 6 }, 0.7);
      await play.tw.to(cake.position, { x: mouth.x, y: mouth.y - 0.25, z: mouth.z + 0.75 }, 0.7, 'inOut');
      for (const size of [0.75, 0.45, 0.001]) {
        person.setMood('open');
        await play.tw.wait(0.18);
        play.sfx.crunch();
        play.fx.burst(
          { x: mouth.x, y: mouth.y - 0.2, z: mouth.z + 0.9 },
          { shape: 'ball', count: 9, speed: 2.8, size: 0.1, gravity: 8 },
        );
        await play.tw.scale(cake, size, 0.12, 'out');
        person.chew(0.4);
        await play.tw.wait(0.42);
      }
      play.remove(cake, 0);
      person.setMood('happy');
      await play.win('Donatnya enak!');
      await play.remove(person);
      next();
    };

    next();
    play.hint = () =>
      ready && {
        type: 'drag',
        at: cake,
        to: { x: cake.position.x < 0 ? 2.2 : -2.2, y: TRAY.y + (rolled % 2 ? 0.4 : -0.3), z: 3 },
      };
  },
};
