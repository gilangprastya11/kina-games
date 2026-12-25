// Peel off the plasters. Under every one is a kiss.
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { ball, box, group, puffy, heartShape } from '../kit/shapes.js';
import { glossy, toy } from '../kit/materials.js';

const COLOURS = ['#ff9f7a', '#7fd0ff', '#ffd23f', '#c8a2ff', '#8fe08a'];

function plaster(colour) {
  const g = group(
    box(0.86, 0.32, 0.07, toy(colour, { rough: 0.7 }), 0, 0, 0, 0.034),
    box(0.3, 0.28, 0.09, '#fff4e4', 0, 0, 0.005, 0.03),
  );
  for (const x of [-0.33, -0.24, 0.24, 0.33])
    for (const y of [-0.06, 0.06]) g.add(ball(0.017, '#ffffff', x, y, 0.036));
  return g;
}

// Places on the face (x, y on the head) and how much each plaster is turned.
const PLACES = [
  [-0.3, 0.42, 0.5],
  [0.62, -0.16, -0.7],
  [-0.62, -0.36, 0.9],
  [0.28, -0.7, 0.2],
  [0.36, 0.44, -0.4],
];

export default {
  id: 'plester',
  title: 'Lepas plester',
  say: 'Lepas plesternya, pelan-pelan!',
  place: 'bedroom',
  sky: ['#6f9df2', '#c9dcff'],
  mat: '#9cbcf8',
  icon() {
    const a = plaster('#ff9f7a');
    a.scale.setScalar(2);
    a.rotation.z = 0.6;
    const b = plaster('#7fd0ff');
    b.scale.setScalar(2);
    b.rotation.z = -0.6;
    b.position.z = -0.12;
    return group(a, b);
  },

  start(play) {
    play.frame({ w: 6.4, h: 7.2, y: 0 });
    const people = ['ayah', 'mamah', 'kina', 'akung', 'nenek'];
    let round = 0;
    let person;
    let plasters = [];

    const next = () => {
      person = member(people[round++ % people.length]);
      const s = 2 / (person.spec.size ?? 1);
      person.scale.setScalar(s);
      play.add(person, 0, -person.head.position.y * s + 0.2, 0);
      play.popIn(person, 0, s);
      person.setMood('sad');
      plasters = PLACES.map(([x, y, turn], i) => {
        const p = plaster(COLOURS[(i + round) % COLOURS.length]);
        const holder = group(p);
        const d = new THREE.Vector3(x, y, Math.sqrt(Math.max(0.05, 1 - x * x - y * y)));
        holder.position.copy(d).multiplyScalar(1.045);
        holder.lookAt(d.multiplyScalar(5));
        p.rotation.z = turn;
        person.head.add(holder);
        const start = { x: 0, y: 0 };
        play.on(holder, {
          r: 0.75,
          slop: 12,
          down: (pt) => {
            Object.assign(start, { x: pt.x, y: pt.y });
            play.sfx.squeak();
            play.tw.to(p.position, { z: 0.12 }, 0.12);
          },
          move: (pt) => Math.hypot(pt.x - start.x, pt.y - start.y) > 24 && peel(holder),
          up: () => peel(holder),
        });
        return holder;
      });
    };

    const peel = async (holder) => {
      if (holder.userData.off) return;
      holder.userData.off = true;
      play.input.off(holder);
      play.sfx.peel();
      const p = holder.children[0];
      const at = holder.getWorldPosition(new THREE.Vector3());
      const kiss = puffy(heartShape(0.3), 0.03, glossy('#f2547d'), 0, 0, 0.03, 0.04);
      holder.add(kiss);
      play.popIn(kiss, 0.1, 1);
      play.root.attach(p);
      play.tw.to(p.rotation, { x: -2.4, z: p.rotation.z + 2 }, 0.8);
      play.tw.to(p.position, { x: at.x * 1.7, z: 3 }, 0.8, 'linear');
      play.tw.to(p.position, { y: at.y + 0.6 }, 0.25).then(async () => {
        await play.tw.to(p.position, { y: -6 }, 0.6, 'in');
        play.remove(p, 0);
      });
      person.setMood('kiss');
      play.tw.wait(0.25).then(() => {
        play.sfx.kiss();
        play.say('Muah!');
        play.fx.burst(at.setZ(at.z + 0.4), { shape: 'heart', count: 6, speed: 2, size: 0.26, gravity: -0.5 });
      });
      if (!plasters.every((x) => x.userData.off)) {
        play.tw.wait(0.8).then(() => plasters.some((x) => !x.userData.off) && person.relax());
        return;
      }
      await play.tw.wait(0.9);
      person.setMood('happy');
      await play.win('Sudah sembuh!');
      await play.remove(person);
      next();
    };

    next();
    play.hint = () => {
      const h = plasters.find((x) => !x.userData.off);
      return h && { type: 'tap', at: h };
    };
  },
};
