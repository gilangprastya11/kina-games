// The rooster wakes the sun: every crow lifts it a little.
import { animalSound } from '../core/sfx.js';
import { member } from '../characters/family.js';
import { makeAnimal } from '../kit/animals.js';
import { egg, group, puffy, rope, starShape } from '../kit/shapes.js';
import { glossy, glow, toy } from '../kit/materials.js';
import { bush, prop } from '../kit/nature.js';

const CROWS = 5;
const FLOOR = -2.5;
const LOW = -1.55;
const HIGH = 2.75;

/** The sun, asleep until `wake(true)`. */
function sunFace() {
  const dark = glossy('#5a2a12');
  const line = toy('#8a3f12');
  const arc = (w, h) =>
    rope(
      [-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((k) => [k * w, -h * Math.sqrt(1 - k * k), 0.03 * (1 - k * k)]),
      0.035,
      line,
    );
  const shut = group();
  const open = group();
  for (const s of [-1, 1]) {
    const lid = arc(0.17, 0.12);
    lid.position.set(s * 0.36, 0.08, 0.76);
    shut.add(lid);
    open.add(
      egg(0.12, 0.17, 0.06, dark, s * 0.36, 0.08, 0.74),
      egg(0.04, 0.045, 0.02, glow('#ffffff', 1), s * 0.36 - 0.03, 0.15, 0.79),
    );
  }
  const smile = arc(0.2, 0.14);
  smile.position.set(0, -0.22, 0.8);
  const cheeks = [-1, 1].map((s) => egg(0.17, 0.11, 0.05, '#ff8f6b', s * 0.6, -0.2, 0.62));
  const face = group(prop('sun'), shut, open, smile, ...cheeks);
  const rays = Array.from({ length: 12 }, (_, i) => {
    const holder = group(prop('ray'));
    holder.children[0].position.y = 1.2;
    holder.rotation.z = (i / 12) * Math.PI * 2;
    return holder;
  });
  const g = group(face, ...rays);
  g.traverse((o) => (o.castShadow = false));
  const wake = (on) => {
    shut.visible = !on;
    open.visible = on;
    cheeks.forEach((c) => (c.visible = on));
  };
  wake(false);
  return Object.assign(g, { face, rays, wake });
}

export default {
  id: 'matahari',
  title: 'Halo, Matahari',
  say: 'Pencet ayam jagonya!',
  place: 'farm',
  sky: ['#8fd3ff', '#fff1c9'],
  mat: '#ffd98a',
  tune: null,
  icon() {
    const s = sunFace();
    s.wake(true);
    const r = makeAnimal('jago');
    r.scale.setScalar(0.7);
    r.position.set(-0.95, -1.75, 1.2);
    return group(s, r);
  },

  start(play) {
    play.frame({ w: 7, h: 9, y: 0.9, tilt: 0.1 });
    play.ground('', FLOOR);
    const sun = play.add(sunFace(), 0.2, LOW, -3.2);
    sun.scale.setScalar(1.25);
    sun.rays.forEach((r) => r.scale.setScalar(0.001));
    // The sun sleeps behind these bushes.
    for (const [x, s] of [
      [-3.9, 0.95],
      [-1.8, 1.1],
      [0.5, 1.2],
      [2.7, 1.05],
      [4.8, 0.95],
    ])
      play.add(bush('#ffffff', s), x, FLOOR, -1.7);
    play.add(prop('stump'), -1.75, FLOOR, 0.9).scale.setScalar(0.5);
    const rooster = play.add(makeAnimal('jago'), -1.75, FLOOR + 0.62, 0.9);
    rooster.rotation.y = 0.3;
    const kina = play.add(member('kina'), 1.75, FLOOR, 0.7);
    kina.rotation.y = -0.2;
    const stars = Array.from({ length: 10 }, (_, i) => {
      const s = puffy(starShape(0.15), 0.04, glow('#fff2b8', 1), 0, 0, 0, 0.03);
      s.castShadow = false;
      return play.add(s, Math.sin(i * 2.3) * 3.1, 2.4 + ((i * 1.37) % 2.8), -4.5);
    });
    let crows = 0;
    let busy = false;
    const sky = { day: 0 };

    const colour = () => {
      const { day } = sky;
      const mix = (a, b) => a + (b - a) * day;
      play.world.filter(mix(0.13, 1), mix(0.17, 1), mix(0.42, 1));
      play.stage.setLight(mix(0.22, 1));
    };

    const crow = async () => {
      if (busy) return;
      crows++;
      busy = true;
      animalSound.jago();
      play.squash(rooster, -0.14);
      play.tw.to(rooster.head.rotation, { x: -0.5 }, 0.9, 'yoyo');
      const beak = rooster.head.getWorldPosition(kina.position.clone());
      play.fx.burst(beak, {
        shape: 'note',
        count: 4,
        speed: 2,
        size: 0.3,
        gravity: -1,
        life: 1.2,
        flat: true,
      });
      const part = crows / CROWS;
      stars.slice(0, Math.ceil(part * stars.length)).forEach((s) => play.tw.scale(s, 0.001, 0.5, 'in'));
      play.tw.to(sky, { day: part }, 0.9, 'inOut', { onUpdate: colour });
      play.tw.to(sun.rotation, { z: crows % 2 ? 0.12 : -0.12 }, 0.8, 'inOut');
      await play.tw.to(sun.position, { y: LOW + (HIGH - LOW) * part }, 0.9, 'outBack');
      if (crows < CROWS) {
        busy = false;
        return;
      }
      play.tw.to(sun.rotation, { z: 0 }, 0.3);
      sun.wake(true);
      play.sfx.chime();
      sun.rays.forEach((r, i) => play.tw.scale(r, 1, 0.5, 'outBack', { delay: i * 0.04 }));
      play.squash(sun.face, 0.12);
      kina.setMood('happy');
      kina.state.waving = true;
      await play.win('Selamat pagi, Matahari!');
      await play.tw.wait(0.6);
      night();
    };

    const night = async () => {
      play.say('Malam lagi. Bangunkan, yuk!');
      kina.state.waving = false;
      kina.setMood('sleep');
      sun.wake(false);
      sun.rays.forEach((r) => play.tw.scale(r, 0.001, 0.4, 'in'));
      play.tw.to(sky, { day: 0 }, 1.2, 'inOut', { onUpdate: colour });
      await play.tw.to(sun.position, { y: LOW }, 1.2, 'inOut');
      stars.forEach((s, i) => play.tw.scale(s, 1, 0.4, 'outBack', { delay: i * 0.04 }));
      crows = 0;
      busy = false;
    };

    colour();
    kina.setMood('sleep');
    play.on(rooster, { slop: 60, tap: crow });
    play.on(sun, { slop: 0, priority: -1, tap: () => play.squash(sun.face, 0.1) });
    play.tick((dt, t) => {
      sun.rays.forEach((r, i) => (r.children[0].position.y = 1.2 + Math.sin(t * 3 + i * Math.PI) * 0.05));
    });
    play.hint = () => !busy && { type: 'tap', at: rooster };
  },
};
