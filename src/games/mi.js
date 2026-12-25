// Noodles: pull the chopsticks apart, then slurp the bowl empty.
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { group, rope } from '../kit/shapes.js';
import { toy } from '../kit/materials.js';
import { prop } from '../kit/nature.js';
import { tableCloth } from '../kit/table.js';

const PEOPLE = ['ayah', 'kina', 'mamah', 'akung', 'bubu', 'uti', 'raline', 'nenek'];
const SLURPS = 5;
const SNAP = 0.42; // how far apart the sticks go before they snap

function noodleBowl() {
  const noodles = prop('noodles');
  const topping = prop('topping');
  return Object.assign(group(prop('bowl'), prop('soup'), noodles, topping), { noodles, topping });
}

/** Two sticks that hang together at the top. */
function chopsticks() {
  const sticks = [-1, 1].map((side) => {
    const stick = prop('chopstick');
    stick.children[0].position.y -= 3;
    stick.position.x = side * 0.115;
    return Object.assign(stick, { side });
  });
  const open = (k) => sticks.forEach((s) => (s.rotation.z = s.side * k));
  return Object.assign(group(...sticks), { sticks, open });
}

export default {
  id: 'mi',
  title: 'Makan mi',
  say: 'Tarik sumpitnya!',
  place: 'kitchen',
  sky: ['#8fd3ff', '#e2f6ff'],
  mat: '#ff9d7a',
  tune: 'jacques',
  icon() {
    const b = noodleBowl();
    b.rotation.x = 0.5;
    const c = chopsticks();
    c.open(0.12);
    c.scale.setScalar(0.85);
    c.position.set(1.7, 2.2, 0.3);
    c.rotation.z = -0.6;
    return group(b, c);
  },

  start(play) {
    play.frame({ w: 7, h: 10, y: 0.7 });
    play.add(tableCloth());
    let round = 0;
    let person, bowl, pair;
    let step = 'wait';
    let eaten = 0;
    let busy = false;

    const next = () => {
      person = member(PEOPLE[round++ % PEOPLE.length]);
      const s = 1.35 / (person.spec.size ?? 1);
      person.scale.setScalar(s);
      play.add(person, 0, -person.head.position.y * s + 3.3, -0.9);
      play.popIn(person, 0, s);
      bowl = play.add(noodleBowl(), 0, -2.15, 2.8);
      bowl.rotation.x = 0.72;
      bowl.scale.setScalar(0.95);
      play.popIn(bowl, 0.15, 0.95);
      play.on(bowl, { slop: 40, tap: slurp });
      pair = play.add(chopsticks(), 0, 1.45, 4);
      play.popIn(pair, 0.35, 0.85);
      eaten = 0;
      let start = null;
      let ticks = 0;
      play.on(pair, {
        slop: 60,
        priority: 1,
        down: (p) => (start = p.at(4).x),
        move: (p) => {
          if (step !== 'pull' || start === null) return;
          const k = Math.abs(p.at(4).x - start) / 3;
          pair.open(Math.min(k, SNAP));
          // They creak while they bend.
          if (Math.floor(k * 14) > ticks) {
            ticks = Math.floor(k * 14);
            play.sfx.tick();
          }
          if (k >= SNAP) snap();
        },
        up: () => {
          start = null;
          ticks = 0;
          if (step === 'pull')
            pair.sticks.forEach((s) => play.tw.to(s.rotation, { z: 0 }, 0.3, 'outElastic'));
        },
      });
      step = 'pull';
    };

    const snap = async () => {
      step = 'wait';
      play.input.off(pair);
      play.sfx.crunch();
      play.sfx.pop(1.3);
      play.fx.burst({ x: 0, y: 1.4, z: 4.2 }, { count: 10, speed: 3, size: 0.18 });
      person.setMood('happy');
      play.say('Krek! Ayo makan!');
      pair.sticks.forEach((s) => {
        play.tw.to(s.position, { x: s.side * 0.7 }, 0.25, 'outBack');
        play.tw.to(s.rotation, { z: 0 }, 0.25);
      });
      await play.tw.wait(0.45);
      // Into the noodles they go.
      pair.sticks.forEach((s) => play.tw.to(s.position, { x: s.side * 0.17 }, 0.4, 'inOut'));
      play.tw.to(pair.rotation, { z: -0.55, x: 0.2 }, 0.5, 'inOut');
      await play.tw.to(pair.position, { x: 1.75, y: 0.35, z: 3.6 }, 0.5, 'inOut');
      person.relax();
      step = 'eat';
    };

    const slurp = async () => {
      if (step !== 'eat' || busy) return;
      busy = true;
      eaten++;
      person.setMood('open');
      const mouth = person.mouthPosition().add(new THREE.Vector3(0, -0.12, 0.12));
      const drop = new THREE.Vector3(0, bowl.position.y + 0.35, 3.0).sub(mouth);
      const strands = group(
        ...[-0.16, -0.05, 0.06, 0.17].map((x, i) =>
          rope(
            [
              [x * 0.4, 0, 0],
              [x + 0.05, drop.y * 0.35, drop.z * 0.55],
              [x - 0.05 * (i % 2 ? 1 : -1), drop.y * 0.7, drop.z * 0.95],
              [x * 1.6, drop.y, drop.z],
            ],
            0.055,
            toy('#ffd565'),
          ),
        ),
      );
      play.add(strands, mouth.x, mouth.y, mouth.z);
      play.sfx.slurp();
      const left = 1 - eaten / SLURPS;
      play.tw.to(pair.position, { y: 0.75 }, 0.5, 'yoyo');
      play.tw.to(
        bowl.noodles.scale,
        { x: 0.45 + left * 0.55, y: 0.2 + left * 0.8, z: 0.45 + left * 0.55 },
        0.5,
      );
      play.tw.to(bowl.noodles.position, { y: -0.45 * (1 - left) }, 0.5);
      if (eaten === 3) play.tw.scale(bowl.topping, 0.001, 0.4, 'in');
      else play.tw.to(bowl.topping.position, { y: -0.2 * eaten }, 0.4);
      await play.tw.scale(strands, 0.001, 0.55, 'inOut');
      play.remove(strands, 0);
      person.chew(0.45);
      play.fx.burst(mouth, {
        shape: 'ball',
        count: 6,
        speed: 2,
        size: 0.1,
        colours: ['#ffd565', '#f0a045', '#8bd46a'],
      });
      await play.tw.wait(0.45);
      busy = false;
      if (eaten < SLURPS) return;
      step = 'wait';
      play.tw.scale(bowl.noodles, 0.001, 0.2, 'in');
      person.setMood('happy');
      await play.win('Kenyang! Enak sekali!');
      play.remove(pair);
      play.remove(bowl);
      await play.remove(person);
      next();
    };

    next();
    play.hint = () => {
      if (step === 'pull')
        return { type: 'drag', at: { x: 0.25, y: -0.4, z: 4 }, to: { x: 1.9, y: -0.4, z: 4 } };
      return step === 'eat' && !busy ? { type: 'tap', at: bowl } : null;
    };
  },
};
