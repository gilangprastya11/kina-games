// Kina and a very big slice of watermelon.
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { watermelon } from '../kit/food.js';
import { group } from '../kit/shapes.js';

export default {
  id: 'semangka',
  title: 'Makan semangka',
  say: 'Ayo makan semangka!',
  place: 'beach',
  sky: ['#4a8fe0', '#a9dcff'],
  mat: '#6fb2f2',
  tune: 'lamb',
  icon() {
    const w = watermelon(1.5);
    w.rotation.z = -0.15;
    return group(w);
  },

  start(play) {
    play.frame({ w: 6.6, h: 8, y: 0.2 });
    const people = ['kina', 'ayah', 'mamah', 'raline'];
    let round = 0;
    let person;
    let melon;
    let bites = [];
    let cooling = 0;

    const next = () => {
      person = member(people[round++ % people.length]);
      const s = 1.62 / (person.spec.size ?? 1);
      person.scale.setScalar(s);
      play.add(person, 0, -person.head.position.y * s + 1.25, 0);
      play.popIn(person, 0, s);
      melon = play.add(watermelon(2.15), 0, -0.55, 2.05);
      play.popIn(melon, 0.25);
      bites = [...melon.bites];
    };

    /** Pieces with nothing left above them. */
    const reachable = () =>
      bites.filter(
        (b) => !bites.some((o) => o.userData.col === b.userData.col && o.userData.row < b.userData.row),
      );

    const bite = async (p) => {
      if (cooling > 0 || !bites.length) return;
      cooling = 0.24;
      const at = p.at(2.2);
      const world = new THREE.Vector3();
      const piece = reachable().reduce((a, b) => {
        const d = (o) => o.getWorldPosition(world).distanceTo(at) + o.userData.row * 0.6;
        return d(b) < d(a) ? b : a;
      });
      bites.splice(bites.indexOf(piece), 1);
      const mouth = person.mouthPosition();
      person.setMood('open');
      play.tw.to(melon.position, { x: -piece.position.x * 0.45, y: -0.5 - piece.position.y * 0.35 }, 0.12);
      play.sfx.crunch();
      melon.attach(piece);
      await play.tw.scale(piece, 0.001, 0.14, 'in');
      piece.removeFromParent();
      person.chew(0.5);
      play.fx.burst(
        { x: mouth.x, y: mouth.y - 0.1, z: 2.4 },
        {
          shape: 'ball',
          count: 8,
          speed: 3,
          size: 0.13,
          gravity: 9,
          colours: ['#f5455c', '#ff8a95', '#3a2226'],
        },
      );
      if (bites.length) return;
      await play.tw.wait(0.5);
      play.tw.to(melon.position, { y: -7 }, 0.7, 'in');
      person.setMood('happy');
      await play.win('Segar! Semangkanya habis!');
      play.remove(melon, 0);
      await play.remove(person);
      next();
    };

    play.any({ down: bite, move: bite });
    play.tick((dt) => (cooling -= dt));
    next();
    play.hint = () => bites.length && { type: 'tap', at: melon };
  },
};
