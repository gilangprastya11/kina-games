// The dinosaur ride: put the coins in, watch the lamps go on, and off it goes.
import { TUNES } from '../core/music.js';
import { animalSound, bell } from '../core/sfx.js';
import { member } from '../characters/family.js';
import { makeAnimal } from '../kit/animals.js';
import { ball, group, ring, tube } from '../kit/shapes.js';
import { glow } from '../kit/materials.js';
import { prop } from '../kit/nature.js';
import { NUMBERS } from '../parent/phrases.js';

const COINS = 6;
const FLOOR = -2.4;
const SLOT = { x: 0, y: FLOOR + 0.6, z: 2.35 };
const LAMPS = ['#ff5d8f', '#ffc93c', '#4fc3f7', '#7ed957', '#b388ff', '#ff8a4c'];

/** Round arch with a lamp for every coin. */
function arch() {
  const pink = '#ff6f91';
  const g = group(
    ring(3, 0.11, pink, 0, 0, 0, Math.PI),
    tube(0.11, 0.11, 2.2, pink, -3, -1.1, 0),
    tube(0.11, 0.11, 2.2, pink, 3, -1.1, 0),
  );
  const lamps = LAMPS.map((colour, i) => {
    const a = Math.PI * (0.86 - (0.72 * i) / (COINS - 1));
    const lamp = ball(0.25, glow('#cfc6d8', 0), Math.cos(a) * 3, Math.sin(a) * 3, 0.1);
    g.add(lamp);
    return Object.assign(lamp, { colour });
  });
  return Object.assign(g, { lamps });
}

const light = (lamp, on) => {
  lamp.material.color.set(on ? lamp.colour : '#cfc6d8');
  lamp.material.emissive.set(on ? lamp.colour : '#000000');
  lamp.material.emissiveIntensity = on ? 0.8 : 0;
};

export default {
  id: 'dino',
  title: 'Naik dino',
  say: 'Masukkan koinnya!',
  place: 'street',
  sky: ['#8fd3ff', '#e2f6ff'],
  mat: '#8fdc7a',
  tune: null,
  icon() {
    const d = makeAnimal('dino');
    d.rotation.y = 0.5;
    const c = prop('coin');
    c.position.set(1.2, 0.5, 1.3);
    return group(d, c);
  },

  start(play) {
    play.frame({ w: 7.4, h: 8.6, y: 0.5, tilt: 0.14 });
    play.ground('#f0c79a', FLOOR);
    play.add(prop('ride'), 0, FLOOR, 0).scale.setScalar(0.9);
    const gate = play.add(arch(), 0, -0.2, -1);
    const mount = play.add(group(), 0, FLOOR + 0.62, 0);
    mount.rotation.y = 0.95;
    const dino = play.add(makeAnimal('dino'), 0, 0, 0, mount);
    dino.scale.setScalar(1.12);
    const riders = ['kina', 'raline'];
    let round = 0;
    let rider;
    let coins = [];
    let paid = 0;
    let riding = false;
    let speed = 0;
    let swing = 0;

    const next = () => {
      rider = member(riders[round++ % riders.length]);
      rider.scale.setScalar(0.86);
      play.add(rider, 0, 1.14, -0.5, mount);
      rider.rotation.y = -0.65;
      play.popIn(rider, 0, 0.86);
      gate.lamps.forEach((l) => light(l, false));
      paid = 0;
      coins = Array.from({ length: COINS }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const c = play.add(prop('coin'), side * (1.15 + Math.floor(i / 2) * 0.88), FLOOR + 0.46, 2.9);
        c.scale.setScalar(0.86);
        play.popIn(c, i * 0.08, 0.86);
        play.draggable(c, {
          z: 2.9,
          lift: 0.2,
          slop: 26,
          start: () => play.sfx.tick(),
          end: () => insert(c),
        });
        return c;
      });
    };

    const insert = async (c) => {
      coins.splice(coins.indexOf(c), 1);
      play.input.off(c);
      await play.tw.to(c.position, { x: SLOT.x, y: SLOT.y + 0.35, z: SLOT.z + 0.5 }, 0.25, 'inOut');
      play.tw.to(c.rotation, { y: Math.PI / 2 }, 0.15);
      await play.tw.to(c.position, { y: SLOT.y, z: SLOT.z - 0.5 }, 0.25, 'in');
      play.remove(c, 0);
      const lamp = gate.lamps[paid++];
      light(lamp, true);
      play.squash(lamp, 0.5);
      play.sfx.coin();
      const said = play.say(NUMBERS[paid - 1], { after: paid > 1 });
      play.squash(dino, 0.05);
      if (paid < COINS) return;
      await said;
      ride();
    };

    const ride = async () => {
      riding = true;
      play.say('Ayo jalan!');
      rider.setMood('happy');
      rider.state.waving = true;
      play.tw.to({ k: 0 }, { k: 1 }, 0.8, 'inOut', { onUpdate: (k) => (speed = k) });
      const tune = TUNES.jacques.slice(0, 20);
      for (const [i, { midi }] of tune.entries()) {
        bell(midi + 12, { volume: 0.2, length: 0.5 });
        light(gate.lamps[i % COINS], i % 2 === 0);
        if (i % 3 === 0)
          play.fx.burst(
            { x: i % 2 ? 1.6 : -1.6, y: 1.6, z: 1 },
            { shape: 'note', count: 2, speed: 1.4, size: 0.3, gravity: -1, life: 1.4, flat: true },
          );
        if (i % 7 === 3) play.sfx.giggle();
        await play.tw.wait(0.3);
      }
      gate.lamps.forEach((l) => light(l, true));
      await play.win('Asyik! Naik dino!');
      await play.tw.to({ k: 0 }, { k: 1 }, 0.6, 'out', { onUpdate: (k) => (speed = 1 - k) });
      riding = false;
      await play.remove(rider);
      next();
    };

    // The dinosaur likes to be touched, always.
    play.on(dino, {
      slop: 0,
      priority: -1,
      tap: () => {
        animalSound.dino();
        play.tw.to(dino.head.rotation, { x: -0.35 }, 0.5, 'yoyo');
        if (riding) play.sfx.giggle();
      },
    });

    play.tick((dt) => {
      swing += dt * 5.2;
      mount.position.y = FLOOR + 0.62 + (0.16 + Math.sin(swing) * 0.16) * speed;
      mount.rotation.x = Math.sin(swing + 0.6) * 0.13 * speed;
      mount.rotation.z = Math.cos(swing) * 0.05 * speed;
    });
    next();
    play.hint = () => !riding && coins[0] && { type: 'drag', at: coins[0], to: SLOT };
  },
};
