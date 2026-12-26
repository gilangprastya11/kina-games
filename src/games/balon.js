// Pop balloons and count to ten.
import { ball, cone, group, lathe, rope } from '../kit/shapes.js';
import { glossy, toy } from '../kit/materials.js';
import { makeNumber } from '../kit/letters.js';
import { cloud } from '../kit/nature.js';
import { NUMBERS } from '../parent/phrases.js';

const COLOURS = ['#f2547d', '#ffb52e', '#3fa9f5', '#5cc46a', '#9b6ff0', '#ff7f45'];

function balloon(colour) {
  const m = glossy(colour, { rough: 0.12, rim: 0.6 });
  const g = group(
    lathe(
      [
        [0, -0.95],
        [0.3, -0.78],
        [0.72, -0.1],
        [0.72, 0.42],
        [0.42, 0.82],
        [0, 0.95],
      ],
      m,
    ),
    cone(0.12, 0.2, m, 0, -1.0, 0),
    rope(
      [
        [0, -1.1, 0],
        [0.12, -1.6, 0],
        [-0.1, -2.1, 0],
        [0.05, -2.6, 0],
      ],
      0.015,
      '#ffffff',
    ),
  );
  const shine = ball(
    1,
    toy('#ffffff', { emissive: '#ffffff', transparent: true, opacity: 0.55, rim: 0 }),
    -0.34,
    0.45,
    0.52,
  );
  shine.scale.set(0.1, 0.2, 0.05);
  shine.rotation.z = -0.5;
  shine.castShadow = false;
  g.add(shine);
  return g;
}

export default {
  id: 'balon',
  title: 'Hitung balon',
  say: 'Pecahkan balonnya!',
  place: 'clouds',
  sky: ['#6cb8ff', '#e6f5ff'],
  mat: '#a9d4ff',
  tune: 'joy',
  icon() {
    const g = group();
    [
      ['#ffb52e', -0.75, -0.2, -0.3],
      ['#3fa9f5', 0.75, -0.1, -0.3],
      ['#f2547d', 0, 0.3, 0.3],
    ].forEach(([c, x, y, z]) => {
      const b = balloon(c);
      b.children[2].visible = false;
      b.position.set(x, y, z);
      g.add(b);
    });
    return g;
  },

  start(play) {
    play.frame({ w: 7, h: 9 });
    const clouds = [
      play.add(cloud(0.9), -2.5, 3, -5),
      play.add(cloud(0.6), 2.8, 1, -5),
      play.add(cloud(0.7), -1, -2.6, -5),
    ];
    let balloons = [];
    let popped = 0;
    let made = 0;
    let wait = 0;
    let number;

    const send = () => {
      const e = play.edges;
      const b = balloon(COLOURS[made % COLOURS.length]);
      const lanes = 4;
      const lane = ((made++ * 3) % lanes) + 0.5;
      const span = Math.min(e.right - e.left, 11) - 1.6;
      const x = (lane / lanes - 0.5) * span + (Math.random() - 0.5) * 0.5;
      play.add(b, x, e.bottom - 1.2, 0);
      b.userData = { ...b.userData, speed: 1.0 + Math.random() * 0.5, phase: Math.random() * 6, x };
      balloons.push(b);
      play.on(b, { r: 0.8, slop: 34, tap: () => pop(b) });
    };

    const pop = async (b) => {
      if (!balloons.includes(b) || popped >= 10) return;
      balloons = balloons.filter((x) => x !== b);
      popped++;
      play.sfx.balloon(0.85 + popped * 0.05);
      const said = play.say(NUMBERS[popped - 1], { after: popped > 1 });
      play.fx.burst(b.position, { shape: 'strip', count: 16, speed: 5, size: 0.17, gravity: 6 });
      play.remove(b, 0.05);
      if (number) play.remove(number, 0);
      number = play.add(
        makeNumber(popped, COLOURS[popped % COLOURS.length], { size: 1.7, thick: 0.14, gap: 0 }),
        b.position.x * 0.5,
        b.position.y * 0.5,
        1.6,
      );
      play.popIn(number, 0, 1);
      if (popped < 10) return;
      await Promise.all([said, play.tw.wait(0.6)]);
      await play.win('Sepuluh! Kina hebat!');
      play.remove(number);
      number = null;
      popped = 0;
    };

    play.tick((dt, t) => {
      wait -= dt;
      if (wait < 0 && balloons.length < 5) {
        send();
        wait = 0.75;
      }
      const top = play.edges.top + 1.6;
      for (const b of balloons) {
        const u = b.userData;
        b.position.y += u.speed * dt;
        b.position.x = u.x + Math.sin(t * 0.9 + u.phase) * 0.25;
        b.rotation.z = Math.sin(t * 1.2 + u.phase) * 0.09;
        if (b.position.y > top) b.position.y = play.edges.bottom - 1.4; // comes round again
      }
      clouds.forEach((c, i) => (c.position.x += Math.sin(t * 0.2 + i) * dt * 0.2));
    });
    play.hint = () => {
      const e = play.edges;
      const b = popped < 10 && balloons.find((x) => x.position.y > e.bottom + 1 && x.position.y < e.top - 1);
      return b && { type: 'tap', at: b };
    };
  },
};
