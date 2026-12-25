// Getting dressed: pull the straps down and click them on the buttons.
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { group, rope } from '../kit/shapes.js';
import { toy } from '../kit/materials.js';
import { prop } from '../kit/nature.js';

const COLOURS = ['#5b8fe0', '#ff8fb8', '#4fbf98', '#a98cf0'];
const KIDS = ['kina', 'raline'];
const KNOB = { x: 0.19, y: 0.9, z: 0.475 };

/** The dress with its buttons, in the measures of a child's body. */
function dress(colour) {
  const g = group(prop('pinafore', colour), prop('pocket', '#fff0a8'));
  const knobs = [-1, 1].map((s) => {
    const k = prop('knob');
    k.position.set(s * KNOB.x, KNOB.y, KNOB.z);
    g.add(k);
    return k;
  });
  return Object.assign(g, { knobs });
}

/** A strap from the back over the shoulder, with a loop at the end. */
function strap(side, colour) {
  const g = group();
  const clasp = prop('clasp');
  clasp.scale.setScalar(1.15);
  g.add(clasp);
  let band;
  const reach = (x, y, z) => {
    clasp.position.set(x, y, z);
    const from = [side * 0.27, 1.06, 0.12];
    const over = [side * 0.27 + (x - side * 0.27) * 0.35, Math.max(1.12, y + 0.1), 0.36];
    band?.geometry.dispose();
    band?.removeFromParent();
    band = rope([from, over, [x, y + 0.17, z]], 0.05, toy(colour));
    g.add(band);
  };
  const home = [side * 0.92, 0.62, 0.5];
  reach(...home);
  return Object.assign(g, { clasp, reach, home, side, done: false });
}

export default {
  id: 'baju',
  title: 'Pakai baju',
  say: 'Tarik talinya, pasang di kancing!',
  place: 'bedroom',
  sky: ['#ffd9b8', '#fff0dd'],
  mat: '#a9c8ff',
  tune: 'lamb',
  icon() {
    const kina = member('kina');
    kina.setMood('happy');
    kina.star.visible = false;
    kina.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * 0.9));
    const g = dress(COLOURS[0]);
    for (const s of [-1, 1]) {
      const t = strap(s, COLOURS[0]);
      t.reach(s * KNOB.x, KNOB.y + 0.02, KNOB.z + 0.06);
      g.add(t);
    }
    kina.body.add(g);
    return group(kina);
  },

  start(play) {
    play.frame({ w: 4.9, h: 7.9, y: 0.4, tilt: 0.06 });
    play.ground('#e0ba94', -3.2);
    let round = 0;
    let kid, clothes;
    let straps = [];

    const next = () => {
      const colour = COLOURS[round % COLOURS.length];
      kid = member(KIDS[round++ % KIDS.length]);
      const size = 2.02;
      kid.scale.setScalar(size);
      if (kid.star) kid.star.visible = false;
      play.add(kid, 0, -3.2, 0);
      play.popIn(kid, 0, size);
      kid.state.freeArms = true;
      kid.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * 0.75));
      clothes = dress(colour);
      kid.body.add(clothes);
      straps = [-1, 1].map((side) => {
        const s = strap(side, colour);
        clothes.add(s);
        play.on(s.clasp, {
          slop: 60,
          down: () => !s.done && play.sfx.tick(),
          move: (p) => pull(s, p),
          up: () => letGo(s),
        });
        return s;
      });
    };

    const local = new THREE.Vector3();
    const pull = (s, p) => {
      if (s.done) return;
      local.copy(p.at(1.25));
      clothes.worldToLocal(local);
      s.reach(THREE.MathUtils.clamp(local.x, -1.1, 1.1), THREE.MathUtils.clamp(local.y, 0.3, 1.3), 0.62);
      kid.lookAtPoint(local.x * 0.5, -0.3);
      // Either button is fine for either strap, as long as it is free.
      const free = [-1, 1].filter((side) => !straps.some((o) => o.done === side));
      const near = free.find((side) => Math.hypot(local.x - side * KNOB.x, local.y - KNOB.y) < 0.2);
      if (near) fasten(s, near);
    };

    const letGo = (s) => {
      if (s.done) return;
      const at = s.clasp.position;
      const from = [at.x, at.y, at.z];
      play.tw.to({}, {}, 0.4, 'linear', {
        onUpdate: (k) => !s.done && s.reach(...from.map((v, i) => v + (s.home[i] - v) * k)),
      });
    };

    const fasten = async (s, side) => {
      s.done = side;
      play.input.off(s.clasp);
      s.reach(side * KNOB.x, KNOB.y + 0.01, KNOB.z + 0.05);
      play.sfx.click();
      play.squash(clothes.knobs[side < 0 ? 0 : 1], 0.4);
      play.fx.burst(s.clasp.getWorldPosition(new THREE.Vector3()), { count: 8, speed: 2.5, size: 0.14 });
      kid.lookAtPoint(0, 0);
      kid.setMood('open');
      play.say(straps.every((o) => o.done) ? 'Klik! Dua!' : 'Klik! Satu!');
      if (!straps.every((o) => o.done)) return;
      await play.tw.wait(0.5);
      kid.setMood('happy');
      play.sfx.giggle();
      play.tw.to(kid.rotation, { y: Math.PI * 2 }, 1.1, 'inOut');
      await play.tw.wait(0.9);
      kid.state.waving = true;
      await play.win('Cantik sekali!');
      await play.remove(kid);
      next();
    };

    next();
    play.hint = () => {
      const s = straps.find((o) => !o.done);
      const side = s && [s.side, -s.side].find((k) => !straps.some((o) => o.done === k));
      return s && { type: 'drag', at: s.clasp, to: clothes.knobs[side < 0 ? 0 : 1] };
    };
  },
};
