// A full box of tissues, counted down from ten.
import * as THREE from 'three';
import { box, egg, group, mesh } from '../kit/shapes.js';
import { toy } from '../kit/materials.js';
import { makeNumber } from '../kit/letters.js';
import { flower } from '../kit/nature.js';
import { makeAnimal } from '../kit/animals.js';
import { NUMBERS } from '../parent/phrases.js';

function tissue() {
  const g = new THREE.PlaneGeometry(1.9, 2, 20, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const k = (p.getY(i) + 1) / 2; // 0 at the box, 1 at the top edge
    p.setX(i, x * (0.45 + 0.55 * k));
    p.setY(i, p.getY(i) + 0.14 * Math.sin(x * 4) * k);
    p.setZ(i, Math.sin(x * 5) * 0.16 * (1 - k * 0.4) + Math.sin(k * 3) * 0.12);
  }
  g.computeVertexNormals();
  return mesh(g, toy('#ffffff', { side: THREE.DoubleSide, rough: 0.95 }));
}

function tissueBox() {
  const g = group(
    box(3.6, 1.9, 2.2, '#ffd35c', 0, 0, 0, 0.22),
    egg(1.15, 0.06, 0.42, toy('#a9752a'), 0, 0.94, 0),
    box(1.5, 1.2, 0.08, '#ffffff', 0, -0.05, 1.1, 0.04),
  );
  for (const s of [-1, 1]) {
    for (const y of [0.35, -0.45]) {
      const f = flower('#f2547d', '#ffffff', 0.01);
      f.position.set(s * 1.3, y, 1.1);
      g.add(f);
    }
  }
  return g;
}

export default {
  id: 'tisu',
  title: 'Tarik tisu',
  say: 'Tarik tisunya!',
  place: 'nursery',
  sky: ['#5fd6b4', '#c9f7e6'],
  mat: '#7fe0c3',
  icon() {
    const t = tissue();
    t.position.y = 1.5;
    return group(tissueBox(), t);
  },

  start(play) {
    play.frame({ w: 6.4, h: 8.4, y: 0.9 });
    play.ground('#8be3ca', -1.95);
    let left;
    let sheet;
    let number;
    let holder;
    let ready = false;
    let startY = null;
    let said; // done when the last number has been said
    const flying = [];

    const showNumber = () => {
      number && play.remove(number, 0);
      number = makeNumber(left, '#27305f', { size: 0.78, thick: 0.1 });
      play.add(number, 0, -0.05, 1.2, holder);
      play.popIn(number, 0, 1);
    };

    const nextSheet = () => {
      sheet = play.add(tissue(), 0, 0.6, 0, holder);
      play.tw.to(sheet.position, { y: 1.6 }, 0.22, 'outBack').then(() => (ready = true));
    };

    const next = () => {
      left = 10;
      holder = play.add(tissueBox(), 0, -0.95, 0);
      play.popIn(holder);
      play.on(holder, {
        slop: 80,
        down: (p) => (startY = p.y),
        move: (p) => startY - p.y > 26 && pull(),
        up: () => pull(),
      });
      showNumber();
      nextSheet();
    };

    const pull = () => {
      startY = null;
      if (!ready || left <= 0) return;
      ready = false;
      left--;
      play.sfx.paper();
      if (left) said = play.say(NUMBERS[left - 1], { after: true });
      play.squash(holder, 0.06);
      const s = sheet;
      play.root.attach(s);
      play.tw.to(s.scale, { y: 1.35 }, 0.12);
      flying.push({ s, v: 9 + Math.random() * 2, side: (Math.random() - 0.5) * 3, t: 0 });
      showNumber();
      if (left) nextSheet();
      else surprise();
    };

    const surprise = async () => {
      const chick = makeAnimal('anakAyam');
      play.add(chick, 0, -0.9, 0);
      chick.scale.setScalar(1.5);
      await play.tw.wait(0.5);
      play.sfx.boing();
      await play.tw.to(chick.position, { y: 0.0 }, 0.6, 'outBack');
      await said;
      await play.win('Habis! Ada anak ayam!');
      play.input.off(holder);
      play.remove(chick);
      await play.remove(holder);
      next();
    };

    play.tick((dt) => {
      for (const f of [...flying]) {
        f.t += dt;
        f.v = Math.max(-1.6, f.v - dt * 16);
        f.s.position.y += f.v * dt;
        f.s.position.x += (f.side + Math.sin(f.t * 5) * 1.6) * dt;
        f.s.position.z = 0.6;
        f.s.rotation.z = Math.sin(f.t * 5) * 0.5;
        f.s.rotation.x = Math.sin(f.t * 3) * 0.5;
        if (f.t > 1.7) {
          flying.splice(flying.indexOf(f), 1);
          play.remove(f.s, 0.4);
        }
      }
    });

    next();
    play.hint = () => left > 0 && { type: 'drag', at: { x: 0, y: 0.8, z: 1 }, to: { x: 0, y: 3.4, z: 1 } };
  },
};
