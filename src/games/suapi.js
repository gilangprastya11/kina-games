// Feed the family: carry food to the mouth and watch them chew.
import { member } from '../characters/family.js';
import { makeFood, plate, FOOD } from '../kit/food.js';
import { group } from '../kit/shapes.js';
import { tableCloth } from '../kit/table.js';

const PEOPLE = ['ayah', 'kina', 'mamah', 'akung', 'raline', 'nenek', 'bubu', 'uti'];

export default {
  id: 'suapi',
  title: 'Suapi aku',
  say: 'Aku lapar! Suapi, dong!',
  place: 'kitchen',
  sky: ['#8fd3ff', '#e2f6ff'],
  mat: '#8fd3ff',
  tune: 'lamb',
  icon() {
    const s = makeFood('stroberi', 1.1);
    s.position.set(-0.55, 0.1, 0.2);
    const n = makeFood('nasi', 1.15);
    n.position.set(0.35, 0.2, -0.1);
    const p = plate(1.15);
    p.position.y = -0.5;
    p.rotation.x = 0.25;
    return group(p, s, n);
  },

  start(play) {
    play.frame({ w: 7, h: 10, y: 0.7 });
    play.add(tableCloth());
    let round = 0;
    let person;
    let foods = [];
    let fed = 0;

    const next = () => {
      person = member(PEOPLE[round++ % PEOPLE.length]);
      fed = 0;
      const s = 1.35 / (person.spec.size ?? 1);
      person.scale.setScalar(s);
      play.add(person, 0, -person.head.position.y * s + 3.2, -0.9);
      play.popIn(person, 0, s);
      const dish = play.add(plate(2.7), 0, -1.75, 2.2);
      dish.rotation.x = 1.1;
      dish.scale.set(1.08, 0.6, 0.7);
      play.dish = dish;

      const kinds = [...FOOD].sort(() => Math.random() - 0.5).slice(0, 5);
      foods = kinds.map((kind, i) => {
        const f = makeFood(kind, 1.08);
        const x = (i - 2) * 1.18;
        const y = -1.3 - (i % 2) * 0.85;
        play.add(f, x, y, 2.9);
        play.popIn(f, 0.2 + i * 0.08);
        const home = f.position.clone();
        play.draggable(f, {
          z: 2.9,
          lift: 0.3,
          slop: 26,
          start: () => play.sfx.pop(1.2),
          move: () => watch(f),
          end: () => {
            if (f.userData.eaten) return;
            person.relax();
            person.lookAtPoint(0, 0);
            play.tw.to(f.position, { x: home.x, y: home.y, z: home.z }, 0.4, 'outBack');
          },
        });
        return f;
      });
    };

    const watch = async (f) => {
      if (f.userData.eaten) return;
      const m = person.mouthPosition();
      const d = Math.hypot(f.position.x - m.x, f.position.y - m.y);
      person.lookAtPoint((f.position.x - m.x) * 0.16, (f.position.y - m.y) * 0.12);
      if (d < 2.6 && person.state.mood !== 'open') person.setMood('open');
      if (d > 0.85) return;
      f.userData.eaten = true;
      f.userData.held = false;
      play.input.off(f);
      fed++;
      play.tw.to(f.position, { x: m.x, y: m.y, z: m.z + 0.1 }, 0.16);
      await play.remove(f, 0.18);
      play.sfx.crunch();
      person.chew(1);
      person.lookAtPoint(0, 0);
      play.fx.burst(
        { x: m.x, y: m.y, z: m.z + 0.5 },
        {
          shape: 'ball',
          count: 10,
          speed: 2.4,
          size: 0.12,
          gravity: 7,
          colours: ['#ffd9a0', '#ff8f8f', '#fff3c9'],
        },
      );
      // Tummies and cheeks get rounder with every bite.
      play.tw.to(person.body.scale, { x: 1 + fed * 0.07, z: 1 + fed * 0.07 }, 0.4, 'outBack');
      play.tw.to(person.head.scale, { x: 1 + fed * 0.012 }, 0.4, 'outBack');
      if (fed % 2 === 1) play.say('Nyam nyam!');
      if (fed === 5) {
        await play.tw.wait(1.1);
        person.setMood('happy');
        await play.win('Kenyang! Terima kasih, Kina!');
        play.remove(play.dish);
        await play.remove(person);
        next();
      }
    };

    next();
    play.hint = () => {
      const f = foods.find((x) => !x.userData.eaten);
      return f && { type: 'drag', at: f, to: person.mouthPosition() };
    };
  },
};
