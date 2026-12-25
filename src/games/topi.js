// Hats! Put anything on anybody.
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { bucketHat } from '../characters/outfit.js';
import { box, egg, group, ring, tube, puffy, starShape } from '../kit/shapes.js';
import { glossy } from '../kit/materials.js';
import { flower, prop, stool } from '../kit/nature.js';

// Every hat sits on y = 0, the top of the forehead, with a radius near 1.
const HATS = {
  ember: () => bucketHat(),
  pesta: () => prop('hat_pesta'),
  mahkota: () => prop('hat_mahkota'),
  bunga: () => {
    const g = group();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const f = flower(['#ff7fb0', '#ffffff', '#ffb52e'][i % 3], undefined, 0.01);
      f.position.set(Math.sin(a) * 1.04, 0.22, Math.cos(a) * 1.04);
      f.rotation.y = a;
      f.scale.setScalar(1.05);
      g.add(f);
    }
    const band = ring(1.0, 0.08, '#5dbb63', 0, 0.2, 0);
    band.rotation.x = Math.PI / 2;
    g.add(band);
    return g;
  },
  koki: () => prop('hat_koki'),
  kelinci: () => {
    const g = group();
    for (const s of [-1, 1]) {
      const ear = group(
        egg(0.24, 0.8, 0.14, '#ffffff', 0, 0.8, 0),
        egg(0.13, 0.58, 0.08, '#ffb3c8', 0, 0.78, 0.1),
      );
      ear.position.set(s * 0.42, 0.3, 0);
      ear.rotation.z = -s * 0.2;
      g.add(ear);
    }
    const band = ring(1.12, 0.09, '#ffb3c8', 0, -0.72, 0, Math.PI);
    g.add(band);
    return g;
  },
  bintang: () => {
    const g = group(ring(1.12, 0.07, '#3fa9f5', 0, -0.72, 0, Math.PI));
    for (const s of [-1, 1]) {
      const st = puffy(starShape(0.36), 0.08, glossy('#ffd23f'), s * 0.55, 1.05, 0);
      const wire = tube(0.03, 0.03, 0.7, '#3fa9f5', s * 0.47, 0.58, 0);
      wire.rotation.z = -s * 0.15;
      g.add(st, wire);
    }
    return g;
  },
};

const PEOPLE = ['kina', 'ayah', 'mamah', 'raline', 'uti', 'bubu'];

export default {
  id: 'topi',
  title: 'Topi lucu',
  say: 'Pakai topi, yuk!',
  place: 'nursery',
  sky: ['#ffd0b0', '#fff3df'],
  mat: '#ffb98a',
  tune: 'joy',
  icon() {
    const h = HATS.pesta();
    h.rotation.z = -0.2;
    return group(h);
  },

  start(play) {
    play.frame({ w: 7.4, h: 10, y: -0.1 });
    play.add(box(60, 0.35, 3, '#c98a5a', 0, -4.25, 0.8, 0.12));
    let round = 0;
    let person;
    let hats = [];
    let worn = null;
    let tried = 0;

    const spot = new THREE.Object3D();

    const next = () => {
      person = member(PEOPLE[round++ % PEOPLE.length]);
      const s = 1.35 / (person.spec.size ?? 1);
      person.scale.setScalar(s);
      play.add(person, 0, -person.head.position.y * s + 0.9, -0.4);
      person.add(stool('#5ec1f2'));
      play.popIn(person, 0, s);
      spot.position.set(0, 0.55, 0);
      person.head.add(spot);
      if (person.head.userData.topCurls) person.head.userData.topCurls.visible = true;
      worn = null;
      tried = 0;
      const kinds = Object.keys(HATS)
        .sort(() => Math.random() - 0.5)
        .slice(0, 4);
      hats = kinds.map((k, i) => {
        const h = HATS[k]();
        const home = new THREE.Vector3((i - 1.5) * 1.75, -3.95, 1.6);
        h.userData.home = home;
        play.add(h, home.x, home.y, home.z);
        play.popIn(h, 0.2 + i * 0.1, 0.66);
        play.draggable(h, {
          z: 1.6,
          lift: 0.8,
          slop: 24,
          start: () => {
            play.sfx.pop(1.2);
            if (worn === h) takeOff(h);
            play.tw.scale(h, 1.1, 0.2);
          },
          move: () => {
            person.lookAtPoint(h.position.x * 0.12, (h.position.y - 1) * 0.1);
          },
          end: () => release(h),
        });
        return h;
      });
    };

    const takeOff = (h) => {
      play.root.attach(h);
      h.rotation.set(0, 0, 0);
      worn = null;
      if (person.head.userData.topCurls) person.head.userData.topCurls.visible = true;
    };

    const goHome = (h) => {
      const { x, y, z } = h.userData.home;
      play.tw.to(h.position, { x, y, z }, 0.45, 'outBack');
      play.tw.scale(h, 0.66, 0.3);
    };

    const release = async (h) => {
      person.lookAtPoint(0, 0);
      const top = spot.getWorldPosition(new THREE.Vector3());
      if (Math.hypot(h.position.x - top.x, h.position.y - top.y) > 2.1) return goHome(h);
      if (worn) {
        const old = worn;
        takeOff(old);
        goHome(old);
      }
      worn = h;
      person.head.attach(h);
      if (person.head.userData.topCurls) person.head.userData.topCurls.visible = false;
      play.tw.scale(h, person.spec.hijab ? 1.2 : 1.12, 0.3);
      play.tw.to(h.rotation, { x: -0.14, y: 0, z: 0 }, 0.2);
      play.sfx.boing();
      play.tw.to(h.position, { x: 0, y: person.spec.hijab ? 0.55 : 0.48, z: -0.05 }, 0.3, 'outBack');
      person.setMood('happy');
      play.tw.wait(0.9).then(() => person.relax());
      if (!h.userData.tried) tried++;
      h.userData.tried = true;
      if (tried < 3) return;
      tried = -99;
      hats.forEach((x) => play.input.off(x));
      await play.tw.wait(0.8);
      play.tw.to(person.rotation, { y: Math.PI * 2 }, 1.1, 'inOut');
      await play.win('Lucu sekali!');
      hats.forEach((x) => x !== worn && play.remove(x));
      await play.remove(person);
      next();
    };

    next();
    play.hint = () => {
      const h = hats.find((x) => !x.userData.tried);
      return h && tried >= 0 && { type: 'drag', at: h, to: spot };
    };
  },
};
