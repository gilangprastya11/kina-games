// Food delivery: who asked for what?
import { member, FAMILY_IDS } from '../characters/family.js';
import { makeFood, FOOD } from '../kit/food.js';
import { ball, box, group, puffy, roundedPolygon } from '../kit/shapes.js';
import { toy } from '../kit/materials.js';
import { flower, prop } from '../kit/nature.js';

function scooter() {
  const g = prop('scooter');
  g.wheels = [-0.72, 1.17].map((x) => {
    const w = prop('wheel');
    w.position.set(x, 0.38, 0);
    g.add(w);
    return w;
  });
  return g;
}

// Flowers on the windowsill (they also hide everybody's feet).
function windowBox() {
  const g = group(
    box(2.3, 0.85, 0.7, '#ffffff', 0, 0, 0, 0.14),
    box(2.4, 0.2, 0.8, '#f2547d', 0, 0.36, 0, 0.09),
  );
  ['#ff7fb0', '#ffd23f', '#ffffff', '#b98af5'].forEach((c, i) => {
    const f = flower(c, i === 1 ? '#ff8a3c' : undefined, 0.01);
    f.scale.setScalar(0.62);
    f.position.set((i - 1.5) * 0.55, 0.5 + (i % 2) * 0.05, 0.3);
    g.add(f);
  });
  return g;
}

export default {
  id: 'antar',
  title: 'Antar makanan',
  say: 'Siapa mau makan apa?',
  place: 'street',
  sky: ['#79cfc9', '#d8f6ee'],
  mat: '#86dcd2',
  tune: 'jacques',
  icon() {
    const s = scooter();
    const f = makeFood('donat', 0.8);
    f.position.set(-0.55, 1.85, 0);
    return group(s, f);
  },

  start(play) {
    play.frame({ w: 7.6, h: 10, y: -0.3 });
    play.ground('#e8dcc4', -4.6);
    const roof = Math.max(4.55, play.edges.top - 0.6);
    play.add(
      box(8.3, roof + 4.6, 0.6, toy('#6cc5bd', { rough: 0.9, rim: 0.05 }), 0, (roof - 4.6) / 2, -1.8, 0.06),
    );
    play.add(box(8.6, 0.7, 0.8, toy('#fff3df', { rough: 0.9 }), 0, -4.25, -1.75, 0.08));
    for (let i = 0; i < 3; i++) {
      const tiles = box(
        9.2 - i * 0.5,
        0.42,
        1.5 - i * 0.3,
        toy('#e2694f', { rough: 0.8 }),
        0,
        roof + i * 0.36,
        -1.5,
        0.16,
      );
      play.add(tiles);
    }
    for (const x of [-2.5, 0, 2.5]) {
      play.add(box(2.15, 2.9, 0.3, '#ffffff', x, 0.5, -1.4, 0.2));
      play.add(box(1.8, 2.55, 0.32, toy('#ffe3ad', { rim: 0 }), x, 0.5, -1.36, 0.14));
      play.add(windowBox(), x, -0.95, -0.05);
    }
    const bike = play.add(scooter(), 0, -4.6, 0.9);
    bike.scale.setScalar(1.25);
    let round = 0;
    let orders = [];
    let parked = false;

    const next = async () => {
      const people = [...FAMILY_IDS].sort(() => Math.random() - 0.5).slice(0, 3);
      const kinds = [...FOOD].sort(() => Math.random() - 0.5).slice(0, 3);
      round++;
      orders = people.map((id, i) => {
        const x = (i - 1) * 2.5;
        const who = member(id);
        const s = 0.72 / (who.spec.size ?? 1);
        who.scale.setScalar(s);
        play.add(who, x, -who.head.position.y * s + 0.45, -0.75);
        play.popIn(who, i * 0.12, s);
        const cloudShape = puffy(
          roundedPolygon(
            [
              [-0.8, -0.65],
              [0.8, -0.65],
              [0.8, 0.65],
              [-0.8, 0.65],
            ],
            0.5,
          ),
          0.12,
          toy('#ffffff', { rim: 0 }),
        );
        const wish = makeFood(kinds[i], 0.85);
        wish.position.z = 0.3;
        const bubble = group(cloudShape, ball(0.13, '#ffffff', 0, -0.95, 0), wish);
        play.add(bubble, x, 3.0, -0.5);
        play.popIn(bubble, 0.4 + i * 0.12, 1);
        return { kind: kinds[i], who, bubble, x, done: false };
      });
      bike.position.x = -9;
      play.sfx.engine();
      const mixed = [...orders].sort(() => Math.random() - 0.5);
      mixed.forEach((o, i) => {
        const f = makeFood(o.kind, 1.08);
        const home = { x: (i - 1) * 1.75, y: -2.3 - (i === 1 ? 0 : 0.2), z: 1.8 };
        o.food = play.add(f, home.x - 9, home.y, home.z);
        play.tw.to(f.position, { x: home.x }, 1.0, 'out');
        play.draggable(f, {
          z: 1.8,
          lift: 0.2,
          start: () => play.sfx.pop(1.2),
          move: () => deliver(o, f, 0.8),
          end: () => deliver(o, f, 1.35) || refuse(f, home),
        });
      });
      await play.tw.to(bike.position, { x: 0 }, 1.0, 'out');
      play.sfx.honk();
      parked = true;
    };

    const refuse = (f, home) => {
      // Somebody else's window: a friendly shake of the head, food goes back.
      const near = orders.find((o) => !o.done && Math.hypot(o.x - f.position.x, 0.6 - f.position.y) < 1.3);
      if (near) {
        play.sfx.boing();
        play.tw.to(near.who.rotation, { y: 0.5 }, 0.4, 'yoyo');
        play.squash(near.bubble, 0.2);
      }
      play.tw.to(f.position, { ...home }, 0.45, 'outBack');
    };

    const deliver = (o, f, reach) => {
      if (o.done) return true;
      if (Math.hypot(o.x - f.position.x, 0.5 - f.position.y) > reach) return false;
      o.done = true;
      f.userData.held = false;
      play.input.off(f);
      play.sfx.good();
      const m = o.who.mouthPosition();
      play.tw.to(f.position, { x: m.x, y: m.y, z: m.z + 0.3 }, 0.2);
      play.remove(f, 0.35).then(() => {
        play.sfx.crunch();
        o.who.chew(1.2);
        play.say('Nyam nyam!');
      });
      play.remove(o.bubble);
      play.fx.burst(
        { x: o.x, y: 1.5, z: 0.5 },
        { shape: 'heart', count: 9, speed: 2.6, size: 0.26, gravity: 0 },
      );
      if (orders.every((x) => x.done)) finish();
      return true;
    };

    const finish = async () => {
      parked = false;
      await play.tw.wait(2.2);
      orders.forEach((o) => o.who.setMood('happy'));
      await play.win('Terima kasih, Kina!');
      play.sfx.engine();
      play.tw.to(bike.position, { x: 10 }, 0.9, 'in');
      orders.forEach((o) => play.remove(o.who));
      await play.tw.wait(1);
      next();
    };

    let before = 0;
    play.tick(() => {
      const moved = bike.position.x - before;
      before = bike.position.x;
      if (Math.abs(moved) < 3) bike.wheels.forEach((w) => (w.rotation.z -= moved * 2.4));
    });
    next();
    play.hint = () => {
      const o = parked && orders.find((x) => !x.done);
      return o && { type: 'drag', at: o.food, to: { x: o.x, y: 0.5, z: 1.8 } };
    };
  },
};
