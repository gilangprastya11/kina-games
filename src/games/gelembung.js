// Soap bubbles with little surprises inside. Ten of them, counted one by one.
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { ball, egg, group, puffy, heartShape, starShape } from '../kit/shapes.js';
import { glossy, soap, toy } from '../kit/materials.js';
import { makeAnimal } from '../kit/animals.js';
import { flower } from '../kit/nature.js';
import { LETTER_COLOURS, makeNumber } from '../kit/letters.js';
import { NUMBERS } from '../parent/phrases.js';
import { bubbleWand } from '../kit/bubble-wand.js';

const INSIDE = [
  () => puffy(starShape(0.32), 0.08, glossy('#ffd23f'), 0, 0, 0, 0.06),
  () => puffy(heartShape(0.6), 0.1, glossy('#f2547d'), 0, 0, 0, 0.06),
  () => {
    const d = makeAnimal('bebek');
    d.scale.setScalar(0.3);
    d.position.y = -0.25;
    return group(d);
  },
  () => ball(0.24, glossy('#3fa9f5')),
  () => {
    const f = flower('#ff7fb0', '#ffd23f', 0.01);
    f.scale.setScalar(0.9);
    return group(f);
  },
];

function bubble(r, inside) {
  const film = ball(r, soap());
  film.castShadow = film.receiveShadow = false;
  const shine = egg(
    r * 0.18,
    r * 0.1,
    r * 0.04,
    toy('#ffffff', { emissive: '#ffffff', transparent: true, opacity: 0.85 }),
    -r * 0.42,
    r * 0.5,
    r * 0.72,
  );
  shine.rotation.z = 0.7;
  shine.castShadow = false;
  return group(inside, film, shine);
}

const TEN = 10;
const FLOOR = -2;
const NUMBER = { size: 2.1, thick: 0.14, gap: 0 };

export default {
  id: 'gelembung',
  title: 'Gelembung sabun',
  say: 'Pecahkan gelembungnya!',
  place: 'meadow',
  sky: ['#57bdea', '#d4f4ff'],
  mat: '#8bdcf5',
  tune: 'joy',
  icon() {
    const b = bubble(1, INSIDE[0]());
    const c = bubble(0.55, INSIDE[1]());
    c.position.set(0.95, 0.95, -0.2);
    c.children[0].scale.setScalar(0.6);
    return group(b, c);
  },

  start(play) {
    play.frame({ w: 7.2, h: 9, y: 1.4 });
    play.ground('', FLOOR);
    const kina = member('kina', { hat: true });
    play.add(kina, -2.1, FLOOR, 0.2);
    kina.rotation.y = 0.55;
    const wand = bubbleWand(kina);

    let bubbles = [];
    let found = []; // the surprises, in a row on the grass
    let blown = 0;
    let popped = 0;
    let wait = 0.6;
    let number;

    const blow = () => {
      kina.setMood('kiss');
      play.tw.wait(0.4).then(() => kina.relax());
      play.sfx.bubble();
      const r = 0.6 + Math.random() * 0.3;
      const b = bubble(r, INSIDE[blown++ % INSIDE.length]());
      const from = wand.ring.getWorldPosition(new THREE.Vector3());
      play.add(b, from.x + 0.2, from.y, from.z + 0.2);
      play.popIn(b, 0, 1);
      b.userData = {
        ...b.userData,
        r,
        vx: 0.7 + Math.random() * 1.2,
        vy: 0.45 + Math.random() * 0.5,
        phase: Math.random() * 6,
      };
      bubbles.push(b);
      play.on(b, { r, slop: 34, priority: 1, tap: () => pop(b) });
    };

    /** Big and friendly in the sky, where no bubble hides it. */
    const showNumber = (n) => {
      if (number) play.remove(number, 0);
      number = play.add(makeNumber(n, LETTER_COLOURS[n % LETTER_COLOURS.length], NUMBER), 1.3, 0.3, -1.2);
      play.popIn(number, 0, 1);
    };

    /** The surprise jumps to its place in the row. */
    const land = async (inside, n) => {
      play.root.attach(inside);
      const x = (n - 5.5) * 0.66;
      play.tw.to(inside.rotation, { x: 0, y: 0, z: 0 }, 0.5);
      play.tw.scale(inside, 0.8, 0.6, 'inOut');
      play.tw.to(inside.position, { x, z: 2.2 }, 0.6, 'inOut');
      await play.tw.to(inside.position, { y: 2.2 }, 0.25);
      await play.tw.to(inside.position, { y: FLOOR + 0.3 }, 0.4, 'outBounce');
    };

    const pop = async (b) => {
      if (!bubbles.includes(b)) return;
      bubbles = bubbles.filter((x) => x !== b);
      play.input.off(b);
      const n = ++popped;
      play.sfx.bubblePop(0.85 + n * 0.05);
      const said = play.say(NUMBERS[n - 1], { after: n > 1 });
      play.fx.burst(b.position, {
        shape: 'ball',
        count: 14,
        speed: 4,
        size: 0.1,
        gravity: 4,
        colours: ['#ffffff', '#a8ecff', '#ffd1ee'],
      });
      showNumber(n);
      const [inside] = b.children;
      found.push(inside);
      land(inside, n);
      play.remove(b, 0);
      if (n < TEN) return;
      await Promise.all([said, play.tw.wait(1)]);
      found.forEach((f, i) => play.tw.to(f.position, { y: FLOOR + 1 }, 0.4, 'yoyo', { delay: i * 0.08 }));
      kina.setMood('happy');
      await play.win('Sepuluh! Kina hebat!');
      await Promise.all([number, ...found].map((o) => play.remove(o)));
      kina.relax();
      number = null;
      found = [];
      blown = popped = 0;
    };

    play.on(kina, { slop: 0, tap: () => blown < TEN && blow() });
    play.tick((dt, t) => {
      wait -= dt;
      // Never more than a few at once, so the counting can keep up.
      if (wait < 0 && blown < TEN && bubbles.length < 4) {
        blow();
        wait = 0.9;
      }
      const e = play.edges;
      for (const b of bubbles) {
        const u = b.userData;
        b.position.x += (u.vx + Math.sin(t + u.phase) * 0.3) * dt;
        b.position.y += u.vy * dt;
        // Bubbles turn round softly at the edges: nothing is ever lost.
        if (b.position.x > e.right - u.r) u.vx = -Math.abs(u.vx) * 0.8;
        if (b.position.x < e.left + u.r) u.vx = Math.abs(u.vx);
        if (b.position.y > e.top - u.r - 0.5) u.vy = -Math.abs(u.vy) * 0.6;
        if (b.position.y < -0.6) u.vy = Math.abs(u.vy) + 0.1;
        b.rotation.z = Math.sin(t * 1.4 + u.phase) * 0.2;
      }
    });
    play.hint = () => bubbles[0] && { type: 'tap', at: bubbles[0] };
  },
};
