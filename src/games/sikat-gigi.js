// Brush the hippo's teeth until they sparkle.
import * as THREE from 'three';
import { ball, box, egg, group } from '../kit/shapes.js';
import { glossy, toy } from '../kit/materials.js';
import { prop } from '../kit/nature.js';

const brush = () => prop('toothbrush');

function germ(colour) {
  const g = prop('germ', colour);
  for (const s of [-1, 1])
    g.add(
      egg(0.058, 0.064, 0.03, '#ffffff', s * 0.075, 0.055, 0.155),
      egg(0.032, 0.038, 0.02, glossy('#24161a'), s * 0.07, 0.05, 0.182),
    );
  return g;
}

const tooth = (w, h) => box(w, h, 0.5, glossy('#fff3b8', { own: true, rough: 0.2 }), 0, 0, 0, 0.2);

export default {
  id: 'sikat-gigi',
  title: 'Sikat gigi',
  say: 'Ayo sikat gigi!',
  place: 'bath',
  sky: ['#a8e6ff', '#eefaff'],
  mat: '#b7ecff',
  tune: 'jacques',
  icon() {
    const b = brush();
    b.rotation.set(0.2, 2.6, 0.7);
    return group(b);
  },

  start(play) {
    play.frame({ w: 7, h: 9, y: 0 });
    const hippo = play.add(prop('hippo'));
    for (const s of [-1, 1]) {
      const eye = group(
        egg(0.44, 0.48, 0.2, glossy('#fffaf4'), 0, 0.06, 0.42),
        egg(0.3, 0.35, 0.12, glossy('#3a1d12'), 0, 0.05, 0.56),
        egg(0.19, 0.23, 0.06, glossy('#120807'), 0, 0.05, 0.65),
        ball(0.085, toy('#ffffff', { emissive: '#ffffff' }), -0.1, 0.19, 0.67),
        ball(0.04, toy('#ffffff', { emissive: '#ffffff' }), 0.1, -0.08, 0.69),
      );
      eye.position.set(s * 1.5, 3.8, -0.98);
      hippo.add(eye);
      hippo['eye' + s] = eye;
    }

    const teeth = [];
    const COUNT = 4;
    for (const [y, up] of [
      [1.0, true],
      [-1.35, false],
    ]) {
      for (let i = 0; i < COUNT; i++) {
        const k = i - (COUNT - 1) / 2;
        const t = tooth(1.08, 1.05);
        t.position.set(
          k * 1.18,
          y + (up ? Math.abs(k) * -0.1 : Math.abs(k) * 0.12),
          -0.1 - Math.abs(k) * 0.12,
        );
        hippo.add(t);
        teeth.push(t);
      }
    }
    const tool = play.add(brush(), 2.3, -2.6, 1.8);
    tool.rotation.set(0, Math.PI, 0.5);
    const foam = [];
    let round = 0;
    let locked = false;

    const dirty = new THREE.Color('#ffe27a');
    const clean = new THREE.Color('#ffffff');
    const next = () => {
      teeth.forEach((t, i) => {
        t.userData.dirt = 1;
        t.material.color.copy(dirty);
        t.germ && play.remove(t.germ, 0);
        t.germ = germ(['#6cc04a', '#e8883a', '#9b6ff0'][(i + round) % 3]);
        play.add(t.germ, 0, 0, 0.3, t);
        play.popIn(t.germ, i * 0.06, 1.25);
      });
      round++;
      locked = false;
    };

    const scrub = (p) => {
      const at = p.at(1.2);
      play.tw.stop(tool.position);
      tool.position.set(at.x, at.y, 1.2);
      if (locked) return;
      for (const t of teeth) {
        if (t.userData.dirt <= 0 || Math.hypot(t.position.x - at.x, t.position.y - at.y) > 0.8) continue;
        t.userData.dirt -= 0.085;
        if (Math.random() < 0.5) play.sfx.scrub();
        t.material.color.copy(clean).lerp(dirty, Math.max(0, t.userData.dirt));
        if (Math.random() < 0.45 && foam.length < 60) {
          const f = play.add(
            ball(0.13 + Math.random() * 0.16, toy('#ffffff', { rough: 0.3 })),
            at.x + (Math.random() - 0.5) * 0.9,
            at.y + (Math.random() - 0.5) * 0.7,
            0.5,
          );
          foam.push(f);
          play.popIn(f, 0, 1);
          play.tw.wait(1.4).then(() => {
            foam.splice(foam.indexOf(f), 1);
            play.remove(f, 0.3);
          });
        }
        if (t.userData.dirt > 0) continue;
        play.sfx.chime();
        play.remove(t.germ);
        t.germ = null;
        play.fx.burst(
          { x: t.position.x, y: t.position.y, z: 0.8 },
          { count: 8, speed: 2.4, size: 0.22, gravity: 0, colours: ['#ffffff', '#fff2a8'] },
        );
      }
      if (teeth.every((t) => t.userData.dirt <= 0)) finish();
    };

    const finish = async () => {
      locked = true;
      play.tw.to(hippo.rotation, { z: 0.08 }, 0.8, 'yoyo');
      await play.win('Giginya bersih dan kinclong!');
      next();
    };

    play.any({
      down: scrub,
      move: scrub,
      up: () => play.tw.to(tool.position, { x: 2.3, y: -2.6, z: 1.8 }, 0.5, 'outBack'),
    });
    play.tick((dt, t) => {
      const blink = t % 3.4 < 0.13 ? 0.15 : 1;
      for (const s of [-1, 1]) hippo['eye' + s].scale.y = blink;
    });
    next();
    play.hint = () => {
      const t = !locked && teeth.find((x) => x.userData.dirt > 0);
      if (!t) return null;
      const { x, y } = t.position;
      return {
        type: 'drag',
        at: { x: x - 0.45, y: y - 0.2, z: 1.2 },
        to: { x: x + 0.45, y: y + 0.2, z: 1.2 },
      };
    };
  },
};
