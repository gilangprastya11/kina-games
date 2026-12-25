// Push the swing: every push goes a little higher and closer.
import * as THREE from 'three';
import { bell } from '../core/sfx.js';
import { member } from '../characters/family.js';
import { group, heartShape, stick, puffy, tube } from '../kit/shapes.js';
import { toy } from '../kit/materials.js';
import { prop } from '../kit/nature.js';

const PUSHES = 8;
const FLOOR = -2.9;
const TOP = 4.25;
const LONG = 5.35; // from the beam to the seat
const PUSHERS = ['mamah', 'ayah', 'bubu', 'akung', 'uti', 'nenek'];

/** Seat on two ropes, turning around the beam. */
function swing(rider, long = LONG) {
  const seat = group(prop('bucket', '#5ec1f2'), prop('feet'));
  seat.scale.setScalar(1.14);
  seat.position.y = -long;
  const ropes = [-1, 1].map((s) => {
    const from = new THREE.Vector3(s * 1.12, 0, 0);
    const to = new THREE.Vector3(s * 0.76, -long + 0.36, 0);
    return stick(from, to, 0.055, '#fff1d6');
  });
  const g = group(seat, ...ropes);
  if (!rider) return g;
  rider.position.set(0, -long - 0.32, -0.02);
  g.add(rider);
  return g;
}

function frame() {
  const wood = toy('#d8925a', { rough: 0.7 });
  const g = group();
  const beam = tube(0.16, 0.16, 6.4, wood, 0, TOP, 0);
  beam.rotation.z = Math.PI / 2;
  g.add(beam);
  for (const s of [-1, 1])
    for (const z of [-1.5, 1.2])
      g.add(stick(new THREE.Vector3(s * 2.95, TOP, 0), new THREE.Vector3(s * 3.25, FLOOR, z), 0.14, wood));
  return g;
}

export default {
  id: 'ayunan',
  title: 'Ayunan',
  say: 'Dorong ayunannya!',
  place: 'meadow',
  sky: ['#6fc3ff', '#d9f2ff'],
  mat: '#9be07f',
  tune: 'twinkle',
  icon() {
    const kina = member('kina');
    kina.setMood('happy');
    return group(swing(kina, 2.9));
  },

  start(play) {
    play.frame({ w: 7.4, h: 9, y: 0.9, tilt: 0.1 });
    play.ground('#8fd36f', FLOOR);
    play.add(frame(), 0, 0, -0.4);
    const kina = member('kina');
    const seat = play.add(swing(kina), 0, TOP, -0.4);
    play.people.push(kina);
    const hearts = Array.from({ length: PUSHES }, (_, i) => {
      const material = toy('#d9c7b8', { own: true });
      const h = puffy(heartShape(0.42), 0.08, material, (i - (PUSHES - 1) / 2) * 0.62, TOP + 0.02, -0.12);
      return play.add(h);
    });
    let helper;
    let round = 0;
    let pushes = 0;
    let wide = 0.1; // how far it swings now
    let time = 0;
    let rest = false;

    const call = () => {
      helper = member(PUSHERS[round++ % PUSHERS.length]);
      play.add(helper, -2.2, FLOOR, -1.2);
      helper.rotation.y = 0.35;
      play.popIn(helper, 0, (helper.spec.size ?? 1) * 0.8);
    };

    const push = async (p, object) => {
      if (rest) return;
      pushes++;
      const heart = hearts[pushes - 1];
      heart.material.color.set('#ff5d8f');
      play.squash(heart, 0.5);
      bell(64 + pushes * 2, { volume: 0.22 });
      play.sfx.whoosh();
      if (pushes % 2) play.sfx.giggle();
      kina.setMood('happy');
      helper.setMood('happy');
      helper.state.waving = true;
      play.tw.wait(0.8).then(() => {
        if (rest) return;
        kina.relax();
        helper.state.waving = false;
      });
      const at = kina.mouthPosition();
      play.fx.burst(at, { shape: 'heart', count: 4, speed: 2.4, size: 0.18, gravity: 1 });
      if (pushes < PUSHES) return;
      rest = true;
      await play.tw.wait(0.9);
      helper.setMood('happy');
      helper.state.waving = true;
      kina.setMood('happy');
      play.sfx.giggle();
      await play.win('Wiii! Tinggi sekali!');
      pushes = 0;
      hearts.forEach((h) => h.material.color.set('#d9c7b8'));
      await play.remove(helper);
      call();
      kina.relax();
      rest = false;
    };

    play.on(seat, { slop: 80, tap: push });
    play.tick((dt) => {
      const wanted = 0.09 + (0.42 * pushes) / PUSHES;
      wide += (wanted - wide) * Math.min(1, dt * 1.6);
      time += dt * 2.3;
      seat.rotation.x = -Math.sin(time) * wide;
      kina.head.rotation.x = Math.sin(time) * wide * 0.4;
      // Hands hold on to the ropes.
      kina.state.freeArms = true;
      kina.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * 1.7));
    });
    call();
    play.hint = () => !rest && { type: 'tap', at: kina.body };
  },
};
