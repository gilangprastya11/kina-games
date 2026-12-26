// Pick broccoli, then apples, and hear each one plop into the basket.
import { floret, makeFood } from '../kit/food.js';
import { ball, group } from '../kit/shapes.js';
import { basket, bush, prop } from '../kit/nature.js';
import { NUMBERS } from '../parent/phrases.js';

const SPOTS = [
  [0, 2.75, 0.2],
  [-0.95, 2.5, 0.3],
  [0.95, 2.5, 0.3],
  [-1.75, 1.75, 0.2],
  [1.75, 1.75, 0.2],
  [-0.5, 1.75, 0.85],
  [0.55, 1.8, 0.85],
  [-1.25, 1.0, 0.75],
  [1.25, 1.0, 0.75],
  [0, 0.95, 1.05],
];

const broccoliPlant = () => prop('broplant');

const appleTree = () => {
  const stem = prop('trunk');
  stem.position.z = -0.45;
  const crown = bush('#ffffff', 2.05);
  crown.position.set(0, 0.85, -0.45);
  return group(stem, crown);
};

export default {
  id: 'petik',
  title: 'Petik brokoli',
  say: 'Ayo petik!',
  place: 'farm',
  sky: ['#fff0b8', '#fffaf0'],
  mat: '#cdea9a',
  tune: 'macdonald',
  icon: () => group(makeFood('brokoli', 1.4)),

  start(play) {
    play.frame({ w: 6.6, h: 10, y: -0.3 });
    play.ground('#cfe89a', -4.3);
    if (play.portrait) play.world.horizon = 0.66; // keeps the fence behind the plant
    let round = 0;
    let items = [];
    let inBasket = 0;
    let bowl;
    let plant;

    const next = () => {
      const apples = round++ % 2 === 1;
      plant = play.add(apples ? appleTree() : broccoliPlant(), 0, 0, 0);
      play.popIn(plant);
      bowl = play.add(basket(1.65, apples ? '#e2a15b' : '#63b6e8'), 0, -4.0, 2.4);
      play.popIn(bowl, 0.15);
      inBasket = 0;
      items = SPOTS.map(([x, y, z], i) => {
        const o = apples ? makeFood('apel', 0.85) : group(floret(0.62));
        play.add(o, x, y, apples ? z + 1.1 : z);
        play.popIn(o, 0.25 + i * 0.04, o.scale.x);
        play.on(o, { r: 0.6, slop: 14, tap: () => pick(o) });
        return o;
      });
    };

    const pick = async (o) => {
      if (o.userData.picked) return;
      o.userData.picked = true;
      play.input.off(o);
      const n = inBasket++;
      play.sfx.pop(0.75 + n * 0.05);
      play.fx.burst(o.position, {
        shape: 'ball',
        count: 6,
        speed: 2,
        size: 0.1,
        gravity: 7,
        colours: ['#4da84b', '#8cc653'],
      });
      const a = n * 2.4;
      const r = 0.25 + (n % 3) * 0.33;
      play.tw.to(o.rotation, { z: (n % 2 ? 1 : -1) * 1.2 }, 0.7);
      play.tw.to(o.position, { x: Math.cos(a) * r, z: 2.4 + Math.sin(a) * r * 0.6 }, 0.55, 'linear');
      await play.tw.to(o.position, { y: o.position.y + 0.45 }, 0.14);
      await play.tw.to(o.position, { y: -3.2 + (n > 5 ? 0.45 : 0) }, 0.42, 'in');
      play.sfx.drop();
      const said = play.say(NUMBERS[n], { after: n > 0 });
      play.squash(bowl, 0.08);
      if (items.every((x) => x.userData.picked) && n === items.length - 1) {
        await said;
        await play.win('Keranjangnya penuh!');
        [plant, bowl, ...items].forEach((x) => play.remove(x));
        await play.tw.wait(0.4);
        next();
      }
    };

    // Sliding a finger over the plant picks too.
    play.any({
      move: (p) => {
        const at = p.at(0.8);
        const o = items.find(
          (x) => !x.userData.picked && Math.hypot(x.position.x - at.x, x.position.y - at.y) < 0.5,
        );
        if (o) pick(o);
      },
    });
    next();
    play.hint = () => {
      const o = items.find((x) => !x.userData.picked);
      return o && { type: 'tap', at: o };
    };
  },
};
