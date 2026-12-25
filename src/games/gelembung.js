// Soap bubbles with little surprises inside.
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { ball, egg, group, pill, puffy, ring, heartShape, starShape } from '../kit/shapes.js';
import { glossy, soap, toy } from '../kit/materials.js';
import { makeAnimal } from '../kit/animals.js';
import { flower } from '../kit/nature.js';
import { NUMBERS } from '../parent/phrases.js';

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

const wand = () => group(ring(0.4, 0.07, '#f2547d', 0, 0.5, 0), pill(0.06, 0.8, '#f2547d', 0, -0.4, 0));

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
    play.ground('', -2);
    const kina = member('kina', { hat: true });
    play.add(kina, -2.1, -2.0, 0.4);
    kina.rotation.y = 0.55;
    kina.state.freeArms = true;
    const arm = kina.arms[1];
    arm.pointTo(new THREE.Vector3(0.64, 0.1, 0.76).normalize());
    // The wand stands upright in the hand, whichever way the arm is turned.
    const upright = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.7, 0, 0.7));
    const grip = play.add(new THREE.Group(), 0, 0, 0, arm);
    grip.quaternion.copy(arm.quaternion).invert().multiply(upright);
    const stick = play.add(wand(), 0, -0.45, 0.12, grip);
    stick.rotation.z = -0.4;

    const bubbles = [];
    let popped = 0;
    let wait = 0.6;
    let count = 0;

    const blow = () => {
      kina.setMood('kiss');
      play.tw.wait(0.4).then(() => kina.relax());
      play.sfx.bubble();
      const r = 0.55 + Math.random() * 0.35;
      const b = bubble(r, INSIDE[count++ % INSIDE.length]());
      play.add(b, -1.0, -0.2, 1.4);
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

    const pop = async (b) => {
      if (!bubbles.includes(b)) return;
      bubbles.splice(bubbles.indexOf(b), 1);
      play.input.off(b);
      play.sfx.bubblePop(0.85 + popped * 0.05);
      play.say(NUMBERS[popped % 10]);
      popped++;
      play.fx.burst(b.position, {
        shape: 'ball',
        count: 14,
        speed: 4,
        size: 0.1,
        gravity: 4,
        colours: ['#ffffff', '#a8ecff', '#ffd1ee'],
      });
      const [inside, film, shine] = b.children;
      film.visible = shine.visible = false;
      play.tw.scale(inside, inside.scale.x * 1.5, 0.2);
      await play.tw.to(b.position, { y: b.position.y + 0.5 }, 0.2);
      await play.tw.to(b.position, { y: -6 }, 0.9, 'in');
      play.remove(b, 0);
      if (popped % 10 === 0) play.win();
    };

    play.on(kina, { slop: 0, tap: () => bubbles.length < 12 && blow() });
    play.tick((dt, t) => {
      wait -= dt;
      if (wait < 0 && bubbles.length < 7) {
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
