// "Got your nose!" Pull it off, then put it back. Touching the rest of the
// face names each part.
import { member } from '../characters/family.js';
import { group } from '../kit/shapes.js';

const PEOPLE = ['ayah', 'mamah', 'kina', 'akung', 'uti', 'raline', 'nenek', 'bubu'];

export default {
  id: 'hidung',
  title: 'Ambil hidung',
  say: 'Ambil hidungnya!',
  place: 'meadow',
  sky: ['#ffd58a', '#fff4d8'],
  mat: '#ffcf70',
  icon() {
    const a = member('ayah');
    a.body.visible = false;
    a.nose.scale.multiplyScalar(2.4);
    return group(a);
  },

  start(play) {
    play.frame({ w: 6.6, h: 7.2, y: 0.1 });
    const S = 2.1;
    let round = 0;
    let person;
    let nose;
    let off = false;

    const next = () => {
      const id = PEOPLE[round++ % PEOPLE.length];
      person = member(id);
      off = false;
      const scale = S / (person.spec.size ?? 1);
      person.scale.setScalar(scale);
      play.add(person, 0, -person.head.position.y * scale + 0.35, 0);
      play.popIn(person, 0, scale);

      nose = play.add(person.nose.clone());
      nose.scale.setScalar(S * 1.25);
      nose.visible = false;
      play.on(person.nose, { r: 0.45, priority: 1, tap: (p) => take(p) });

      const part = (object, word, r) => play.on(object, { r, slop: 6, tap: () => touch(object, word) });
      person.eyes.forEach((e) => part(e, 'Mata', 0.4));
      person.ears.forEach((e) => e.visible && part(e, 'Telinga', 0.45));
      person.cheeks.forEach((e) => part(e, 'Pipi', 0.35));
      part(person.mouth, 'Mulut', 0.45);
    };

    const touch = (object, word) => {
      play.say(word);
      play.sfx.pop();
      play.squash(word === 'Mulut' ? person.head : object, word === 'Mulut' ? 0.08 : 0.3);
      if (word === 'Mata') {
        person.setMood('happy');
        play.tw.wait(0.6).then(() => !off && person.relax());
      }
    };

    const home = () => person.nose.getWorldPosition(nose.position.clone());

    const take = async () => {
      if (off) return;
      off = true;
      play.input.off(person.nose);
      nose.position.copy(home());
      nose.position.z += 0.2;
      person.nose.visible = false;
      nose.visible = true;
      person.setMood('open');
      play.sfx.boing();
      play.say('Hidungnya hilang!');
      const side = round % 2 ? 1 : -1;
      await play.tw.to(nose.position, { x: side * 1.9, y: -2.5, z: 2.4 }, 0.8, 'outBounce');
      play.draggable(nose, {
        z: 2.4,
        lift: 0.2,
        priority: 2,
        start: () => play.sfx.pop(1.3),
        move: check,
        end: check,
      });
    };

    const check = async () => {
      const h = home();
      person.lookAtPoint(nose.position.x * 0.15, nose.position.y * 0.1);
      if (Math.hypot(nose.position.x - h.x, nose.position.y - h.y) > 0.75) return;
      nose.userData.held = false;
      play.input.off(nose);
      await play.tw.to(nose.position, { x: h.x, y: h.y, z: h.z + 0.1 }, 0.15);
      person.lookAtPoint(0, 0);
      person.nose.visible = true;
      play.remove(nose, 0);
      play.squash(person.nose, 0.6);
      person.setMood('happy');
      play.sfx.giggle();
      play.fx.burst(h, { shape: 'heart', count: 10, speed: 3, size: 0.3, gravity: 1 });
      await play.win();
      play.input.clear();
      await play.remove(person);
      next();
    };

    next();
    play.hint = () =>
      off ? nose.visible && { type: 'drag', at: nose, to: home() } : { type: 'tap', at: person.nose };
  },
};
