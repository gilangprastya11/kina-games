// A muddy elephant, a sponge, and a rain shower at the end.
import * as THREE from 'three';
import { makeAnimal } from '../kit/animals.js';
import { animalSound } from '../core/sfx.js';
import { group, tube } from '../kit/shapes.js';
import { bush, cloud, prop } from '../kit/nature.js';

const sponge = () => prop('sponge');

// Mud on the elephant, in its own coordinates.
const MUD = [
  [-0.62, 1.15, 0.75, 0.24],
  [0.62, 1.05, 0.75, 0.26],
  [0, 2.27, 0.92, 0.23],
  [-0.42, 1.95, 1.2, 0.17],
  [0.45, 1.6, 1.22, 0.18],
  [-0.95, 1.75, 0.84, 0.2],
  [0.98, 1.95, 0.84, 0.2],
  [0.05, 0.75, 0.95, 0.24],
  [-0.45, 0.3, 0.72, 0.17],
  [0.45, 0.35, 0.72, 0.17],
];

function mud(r) {
  const blob = prop('mud');
  blob.scale.setScalar(r);
  blob.rotation.z = r * 40;
  return group(blob);
}

export default {
  id: 'mandi-gajah',
  title: 'Mandi gajah',
  say: 'Gajahnya kotor. Ayo mandi!',
  place: 'meadow',
  sky: ['#7fe0d0', '#e5fbf2'],
  mat: '#a3ead9',
  tune: 'jacques',
  icon: () => makeAnimal('gajah'),

  start(play) {
    play.frame({ w: 6.6, h: 8.4, y: 0.5 });
    play.ground('#a7dd8d', -2.7);
    play.add(bush('#ffffff', 1.2), -3.3, -2.7, -3);
    play.add(bush('#f0ffe0', 1), 3.4, -2.7, -3);
    const rainCloud = play.add(cloud(1), 0, 8, 0.5);
    play.add(tube(2.5, 2.3, 0.4, '#5ec8ff', 0, -2.6, -0.2));
    const elephant = play.add(makeAnimal('gajah'), 0, -2.5, -0.3);
    elephant.scale.setScalar(2);
    const tool = play.add(sponge(), 2.2, -2.3, 3);
    let spots = [];
    let locked = false;
    const world = new THREE.Vector3();

    const next = () => {
      spots = MUD.map(([x, y, z, r], i) => {
        const s = mud(r);
        play.add(s, x, y, z, elephant);
        s.userData.life = 1;
        s.userData.size = 1;
        play.popIn(s, i * 0.05, 1);
        return s;
      });
      locked = false;
    };

    const scrub = (p) => {
      const at = p.at(2.6);
      play.tw.stop(tool.position);
      tool.position.set(at.x, at.y, 2.6);
      tool.rotation.z = Math.sin(play.time * 20) * 0.12;
      if (locked) return;
      if (Math.random() < 0.3 && Math.abs(at.x) < 2.2 && Math.abs(at.y - 0.4) < 2.6) {
        play.fx.burst(at, {
          shape: 'ball',
          count: 2,
          speed: 1.4,
          size: 0.24,
          gravity: 0.6,
          colours: ['#ffffff', '#e3f8ff'],
          life: 1.2,
        });
      }
      for (const s of [...spots]) {
        s.getWorldPosition(world);
        const q = p.at(world.z);
        if (Math.hypot(world.x - q.x, world.y - q.y) > 0.75) continue;
        s.userData.life -= 0.09;
        if (Math.random() < 0.5) play.sfx.scrub();
        if (s.userData.life > 0) {
          s.scale.setScalar(0.35 + 0.65 * s.userData.life);
          continue;
        }
        spots.splice(spots.indexOf(s), 1);
        play.sfx.bubblePop();
        play.fx.burst(world, {
          shape: 'ball',
          count: 9,
          speed: 2.4,
          size: 0.2,
          gravity: 2,
          colours: ['#ffffff', '#bfeeff'],
        });
        play.remove(s, 0.12);
      }
      if (!spots.length) shower();
    };

    const shower = async () => {
      locked = true;
      elephant.shutEyes = true;
      await play.tw.to(rainCloud.position, { y: 4.4 }, 0.6, 'outBack');
      play.sfx.shower();
      for (let i = 0; i < 9; i++) {
        play.fx.burst(
          { x: (Math.random() - 0.5) * 2.4, y: 3.9, z: 1 },
          {
            shape: 'ball',
            count: 9,
            speed: 1.2,
            size: 0.13,
            gravity: 12,
            up: -1,
            colours: ['#5ec8ff', '#a8e4ff'],
            life: 1.1,
          },
        );
        await play.tw.wait(0.13);
      }
      play.tw.to(rainCloud.position, { y: 8 }, 0.6, 'in');
      elephant.shutEyes = false;
      animalSound.gajah();
      play.squash(elephant, 0.1);
      await play.win('Gajahnya bersih dan wangi!');
      next();
    };

    play.on(elephant.head, { slop: 0, tap: () => locked || play.squash(elephant.head, 0.05) });
    play.any({
      down: scrub,
      move: scrub,
      up: () => play.tw.to(tool.position, { x: 2.2, y: -2.3, z: 3 }, 0.5, 'outBack'),
    });
    next();
    play.hint = () => {
      if (locked || !spots.length) return null;
      const at = spots[0].getWorldPosition(new THREE.Vector3());
      return {
        type: 'drag',
        at: { x: at.x - 0.4, y: at.y - 0.1, z: at.z },
        to: { x: at.x + 0.4, y: at.y + 0.1, z: at.z },
      };
    };
  },
};
