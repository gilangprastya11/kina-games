// Birthday cake: blow out every candle.
import { member } from '../characters/family.js';
import { ball, egg, group, lathe, pill, tube } from '../kit/shapes.js';
import { glossy, glow, toy } from '../kit/materials.js';
import { NUMBERS } from '../parent/phrases.js';
import { prop } from '../kit/nature.js';

function candle(colour) {
  const flame = group(
    egg(0.13, 0.24, 0.13, glow('#ffb52e', 1), 0, 0.12, 0),
    egg(0.07, 0.13, 0.08, glow('#fff3b0', 1.2), 0, 0.06, 0.07),
  );
  flame.position.y = 0.95;
  flame.traverse((o) => (o.castShadow = false));
  const g = group(pill(0.1, 0.6, glossy(colour), 0, 0.4, 0), pill(0.02, 0.08, '#4a3a3a', 0, 0.85, 0), flame);
  return Object.assign(g, { flame, lit: true });
}

function cake() {
  const g = group(
    lathe(
      [
        [0, -0.12],
        [2.3, -0.1],
        [2.45, 0.02],
        [2.3, 0.04],
        [0, 0.04],
      ],
      glossy('#ffffff'),
    ),
    tube(1.95, 1.95, 1.1, toy('#ffb8cf', { rough: 0.6 }), 0, 0.58, 0),
    tube(1.4, 1.4, 0.9, toy('#fff4e0', { rough: 0.6 }), 0, 1.55, 0),
  );
  const cream = toy('#ffffff', { rough: 0.5 });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    g.add(egg(0.29, 0.22, 0.29, cream, Math.cos(a) * 1.85, 1.12, Math.sin(a) * 1.85));
    if (i % 2) g.add(ball(0.14, glossy('#e8304a'), Math.cos(a) * 1.75, 1.36, Math.sin(a) * 1.75));
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.add(egg(0.24, 0.19, 0.24, '#ff8fb1', Math.cos(a) * 1.32, 2.0, Math.sin(a) * 1.32));
    g.add(
      ball(
        0.07,
        ['#5ec8ff', '#ffd23f', '#9b6ff0'][i % 3],
        Math.cos(a) * 1.96,
        0.5 + (i % 2) * 0.2,
        Math.sin(a) * 1.96,
      ),
    );
  }
  return g;
}

export default {
  id: 'kue',
  title: 'Tiup lilin',
  say: 'Tiup lilinnya!',
  place: 'party',
  sky: ['#6a5fc9', '#f7b6cf'],
  mat: '#e5a9dd',
  tune: 'joy',
  icon() {
    const c = cake();
    const k = candle('#3fa9f5');
    k.position.y = 2;
    k.scale.setScalar(1.5);
    return group(c, k);
  },

  start(play) {
    play.frame({ w: 7.4, h: 9.6, y: 0.7, tilt: 0.24 });
    play.stage.setLight(0.9);
    play.ground('#f3c08a', -2.4);
    const table = cake();
    play.add(table, 0, -2.2, 1);
    const people = [
      ['mamah', -2.35, -0.9],
      ['kina', 0, -1.3],
      ['ayah', 2.4, -0.9],
    ].map(([id, x, z]) => {
      const p = member(id);
      play.add(p, x, id === 'kina' ? -0.65 : -1.5, z);
      return p;
    });
    people.forEach((p) => {
      const hat = prop('hat_pesta');
      hat.scale.setScalar(0.62);
      hat.position.set(0.15, p.spec.hijab ? 1.02 : p.spec.id === 'kina' ? 1.16 : 0.96, 0.05);
      hat.rotation.z = -0.14;
      p.head.add(hat);
    });
    let count = 0;
    let out = 0;
    let candles = [];

    const next = () => {
      count = (count % 6) + 1;
      out = 0;
      candles = Array.from({ length: count }, (_, i) => {
        const c = candle(['#3fa9f5', '#ffb52e', '#5cc46a', '#f2547d', '#9b6ff0', '#1fc1b4'][i]);
        const x = (i - (count - 1) / 2) * Math.min(0.62, 2.4 / count);
        c.scale.setScalar(1.25);
        play.add(c, x, 1.98, 0.35 + (i % 2) * 0.42, table);
        play.popIn(c, i * 0.12, 1.25);
        play.on(c.flame, { r: 0.6, slop: 26, tap: () => blow(c) });
        return c;
      });
      play.say(count === 1 ? 'Tiup lilinnya!' : `${NUMBERS[count - 1]} lilin!`);
    };

    const blow = async (c) => {
      if (!c.lit) return;
      c.lit = false;
      play.input.off(c.flame);
      out++;
      const n = out;
      people[1].setMood('kiss');
      play.sfx.puff();
      play.tw.wait(0.4).then(() => people[1].relax());
      const at = c.flame.getWorldPosition(c.position.clone());
      play.fx.burst(at, {
        shape: 'ball',
        count: 8,
        speed: 0.9,
        size: 0.17,
        gravity: -1.6,
        life: 1.2,
        colours: ['#ffffff', '#e4dff5'],
      });
      await play.tw.scale(c.flame, 0.001, 0.15, 'in');
      const said = play.say(NUMBERS[n - 1], { after: n > 1 });
      if (n < count) return;
      await Promise.all([said, play.tw.wait(0.6)]);
      people.forEach((p) => {
        p.setMood('happy');
        p.state.waving = true;
      });
      play.sfx.yay();
      await play.win('Hore! Selamat ulang tahun!');
      people.forEach((p) => {
        p.relax();
        p.state.waving = false;
      });
      candles.forEach((x) => play.remove(x));
      await play.tw.wait(0.4);
      next();
    };

    play.tick((dt, t) => {
      candles.forEach((c, i) => {
        if (!c.lit) return;
        c.flame.scale.set(1 + Math.sin(t * 13 + i) * 0.08, 1 + Math.sin(t * 17 + i * 2) * 0.14, 1);
        c.flame.rotation.z = Math.sin(t * 7 + i) * 0.09;
      });
    });
    next();
    play.hint = () => {
      const c = candles.find((x) => x.lit);
      return c && { type: 'tap', at: c.flame };
    };
  },
};
