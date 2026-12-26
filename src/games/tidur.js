// Bedtime: pull the curtains shut, pull up the blanket, turn off the lamp.
// Curtains and blanket follow the finger and stay where it lets go.
import * as THREE from 'three';
import { playAmbience } from '../core/ambience.js';
import { member } from '../characters/family.js';
import { ball, box, cone, group, tube, puffy, starShape } from '../kit/shapes.js';
import { glow, toy } from '../kit/materials.js';
import { sunToy } from '../kit/nature.js';
import { makeAnimal } from '../kit/animals.js';

const OPEN = 1.72; // how far an open curtain hangs from the middle
const FOLDED = 0.32; // how narrow it is then

export default {
  id: 'tidur',
  title: 'Selamat tidur',
  say: 'Kina mau bobok. Tutup tirainya, ya.',
  place: 'bedroom',
  sky: ['#f6cfa0', '#f3dcc0'],
  mat: '#8d92de',
  tune: 'lullaby',
  icon() {
    const s = new THREE.Shape();
    s.absarc(0, 0, 1, 0.9, Math.PI * 2 - 0.35, false);
    s.absarc(0.42, 0.18, 0.82, -0.72, 1.2, true);
    const moon = puffy(s, 0.25, toy('#ffe08a', { rough: 0.35 }), 0, 0, 0, 0.1);
    return group(
      moon,
      puffy(starShape(0.32), 0.1, '#ffffff', 0.62, 0.5, 0, 0.05),
      puffy(starShape(0.2), 0.08, '#ffffff', 0.95, -0.1, 0, 0.04),
    );
  },

  start(play) {
    play.frame({ w: 7, h: 9.4, y: 0.6, tilt: 0.16 });
    play.ground('#c99a6b', -3.2);
    play.world.prepare('night');

    // Window with the sky outside
    const skyMaterial = new THREE.MeshBasicMaterial({ color: '#9fdcff' });
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.9), skyMaterial);
    const outside = play.add(group(pane), 0, 3.0, -2.2);
    const sun = sunToy(0.5);
    sun.position.set(0.9, 0.5, 0.15);
    outside.add(sun);
    const frame = [
      box(4.7, 0.26, 0.4, '#ffffff', 0, 1.5, 0.1),
      box(4.9, 0.3, 0.6, '#ffffff', 0, -1.5, 0.15),
      box(0.26, 3.1, 0.4, '#ffffff', -2.2, 0, 0.1),
      box(0.26, 3.1, 0.4, '#ffffff', 2.2, 0, 0.1),
      box(0.14, 3, 0.2, '#ffffff', 0, 0, 0.05),
    ];
    outside.add(...frame);

    const curtains = [-1, 1].map((side) => {
      const c = group();
      for (let i = 0; i < 6; i++)
        c.add(
          box(
            0.46,
            3.5,
            0.34,
            i % 2 ? '#7a83d6' : '#929aea',
            side * (0.23 + i * 0.4),
            0,
            (i % 2) * 0.12,
            0.16,
          ),
        );
      play.add(c, side * OPEN, 3.0, -1.6);
      c.scale.x = FOLDED;
      return Object.assign(c, { side });
    });
    play.add(tube(0.08, 0.08, 6, '#8a5a3c', 0, 4.85, -1.6)).rotation.z = Math.PI / 2;

    // Bed
    const bed = play.add(
      group(
        box(4.2, 0.6, 5, '#c57f4d', 0, 0, 0, 0.2),
        box(4.4, 2.2, 0.35, '#c57f4d', 0, 0.8, -2.5, 0.3),
        box(3.8, 0.6, 4.7, '#fff6ea', 0, 0.45, 0, 0.25),
        box(2.4, 0.5, 1.2, '#ffffff', 0, 0.95, -1.6, 0.24),
      ),
      0,
      -2.4,
      0,
    );
    bed.rotation.x = 0.32;
    const kina = member('kina');
    kina.rotation.x = -Math.PI / 2 + 0.75;
    kina.scale.setScalar(0.95);
    kina.position.set(0, 0.55, 1.05);
    bed.add(kina);
    play.people.push(kina);
    const bunny = makeAnimal('kucing');
    bunny.scale.setScalar(0.5);
    bunny.position.set(1.3, 0.95, -0.7);
    bed.add(bunny);
    play.people.push(bunny);

    const blanket = group(
      box(4, 0.55, 3.1, '#6fa8ee', 0, 0, 0, 0.27),
      box(4.04, 0.6, 0.6, '#ffffff', 0, 0.02, -1.5, 0.28),
    );
    for (const [x, z] of [
      [-1.3, -0.4],
      [0, 0.2],
      [1.3, -0.4],
      [-0.7, 0.9],
      [0.7, 0.9],
    ])
      blanket.add(puffy(starShape(0.24), 0.04, '#ffd23f', x, 0.29, z, 0.03));
    blanket.children.slice(2).forEach((s) => (s.rotation.x = -Math.PI / 2));
    blanket.position.set(0, 1.0, 2.2);
    blanket.rotation.x = 0.12;
    bed.add(blanket);

    // Lamp
    const shade = glow('#ffd27a', 0.9);
    const lamp = play.add(
      group(
        tube(0.5, 0.55, 0.16, '#8a5a3c', 0, 0, 0),
        tube(0.07, 0.07, 1.2, '#8a5a3c', 0, 0.6, 0),
        cone(0.62, 0.85, shade, 0, 1.35, 0),
      ),
      2.75,
      -1.35,
      -0.4,
    );
    play.add(box(1.3, 1.9, 1.2, '#e3a873', 0, 0, 0, 0.15), 2.75, -2.3, -0.4);
    const stars = Array.from({ length: 9 }, (_, i) => {
      const s = play.add(
        ball(0.05 + (i % 3) * 0.02, glow('#fff2b8', 1)),
        Math.sin(i * 2.3) * 3,
        2 + ((i * 1.7) % 3),
        -1,
      );
      s.visible = false;
      return s;
    });

    // How far everything is: 0 = day, 1 = ready for the night. The room gets
    // darker with every bit that a curtain or the blanket moves.
    const done = { left: 0, right: 0, blanket: 0, lamp: 0 };
    const DAY_TO_NIGHT = ['#9fdcff', '#dcc8f2', '#ffb59c', '#8068b8', '#23285a'].map(
      (c) => new THREE.Color(c),
    );
    let locked = false;
    const light = () => {
      const night = (done.left + done.right + done.blanket + done.lamp) / 4;
      play.stage.setLight(1 - night * 0.78); // her face stays visible at night
      play.world.blend = night;
      const step = Math.min(3, Math.floor(night * 4));
      skyMaterial.color.lerpColors(DAY_TO_NIGHT[step], DAY_TO_NIGHT[step + 1], night * 4 - step);
      sun.scale.setScalar(Math.max(0.001, 1 - Math.max(0, night * 4 - 2)));
    };
    const ready = () => Object.values(done).every((k) => k === 1);
    const finishStep = (isNew) => {
      if (isNew) play.sfx.chime();
      kina.setMood(done.blanket === 1 ? 'calm' : 'smile');
      if (ready() && !locked) sleep();
    };

    /**
     * Something that follows the finger and stays where it is let go. `pull`
     * says how far the finger went, as a part of the whole way. Close to the
     * end it slides shut by itself.
     */
    const slider = (object, name, { pull, show, sound, ...touch }) => {
      const set = (k) => {
        done[name] = k;
        show(k);
        light();
      };
      let start = null;
      let heard = 0;
      play.on(object, {
        ...touch,
        down: (p) => {
          if (locked) return;
          start = { at: p.at(0), k: done[name] };
          heard = start.k;
        },
        move: (p) => {
          if (!start || locked) return;
          const k = start.k + pull(p.at(0), start.at);
          set(Math.max(0, Math.min(1, k)));
          if (Math.abs(done[name] - heard) < 0.3) return;
          heard = done[name];
          sound();
        },
        up: () => {
          const before = start?.k;
          start = null;
          if (before === undefined || locked || done[name] < 0.8) return;
          const slide = { k: done[name] };
          play.tw.to(slide, { k: 1 }, 0.2, 'out', { onUpdate: () => set(slide.k) }).then(() => {
            set(1);
            finishStep(before < 1);
          });
        },
      });
      return { set };
    };

    const sliders = curtains.map((c) =>
      slider(c, c.side < 0 ? 'left' : 'right', {
        slop: 30,
        // To the middle closes, to the side opens again.
        pull: (now, from) => ((from.x - now.x) * c.side) / OPEN,
        show: (k) => {
          c.position.x = c.side * OPEN * (1 - k);
          c.scale.x = FOLDED + (1 - FOLDED) * k;
        },
        sound: play.sfx.whoosh,
      }),
    );
    sliders.push(
      slider(blanket, 'blanket', {
        slop: 24,
        pull: (now, from) => (now.y - from.y) / 1.1,
        show: (k) => blanket.position.set(0, 1.0 + 0.5 * k, 2.2 - 1.05 * k),
        sound: play.sfx.paper,
      }),
    );

    play.on(lamp, {
      slop: 24,
      tap: () => {
        if (done.lamp || locked) return;
        play.sfx.click();
        shade.emissiveIntensity = 0;
        shade.color.set('#8d7a63');
        play.tw.to(done, { lamp: 1 }, 0.6, 'inOut', { onUpdate: light }).then(() => finishStep(true));
      },
    });

    const sleep = async () => {
      locked = true;
      kina.setMood('sleep');
      playAmbience('night');
      bunny.shutEyes = true;
      stars.forEach((s, i) => {
        s.visible = true;
        play.popIn(s, i * 0.15, 1);
      });
      for (let i = 0; i < 3; i++)
        play.tw.wait(i * 1.1).then(() =>
          play.fx.burst(
            { x: 0.4, y: -0.2, z: 1.5 },
            {
              shape: 'star',
              count: 3,
              speed: 1,
              size: 0.2,
              gravity: -1.4,
              life: 2,
              colours: ['#fff2b8', '#bcd0ff'],
            },
          ),
        );
      await play.win('Selamat tidur, Kina. Mimpi indah.', { calm: true });
      wake();
    };

    const wake = async () => {
      play.sfx.good();
      playAmbience('bedroom');
      const back = { k: 1 };
      play.tw.to(back, { k: 0 }, 1, 'inOut', {
        onUpdate: () => {
          done.lamp = back.k;
          sliders.forEach((x) => x.set(back.k));
        },
      });
      stars.forEach((s) => (s.visible = false));
      bunny.shutEyes = false;
      shade.emissiveIntensity = 0.9;
      shade.color.set('#ffd27a');
      kina.setMood('happy');
      play.say('Selamat pagi, Kina!');
      await play.tw.wait(1.1);
      kina.relax();
      locked = false;
    };

    play.tick((dt, t) =>
      stars.forEach((s, i) => s.visible && s.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.3)),
    );
    play.hint = () => {
      if (locked) return null;
      const c = curtains.find((x) => done[x.side < 0 ? 'left' : 'right'] < 1);
      if (c) {
        const x = c.position.x + c.side * 0.35;
        return { type: 'drag', at: { x, y: 2.6, z: -1 }, to: { x: x - c.side * 2.1, y: 2.6, z: -1 } };
      }
      if (done.blanket < 1)
        return {
          type: 'drag',
          at: blanket,
          to: { x: 0, y: blanket.getWorldPosition(new THREE.Vector3()).y + 1.6, z: 2 },
        };
      return done.lamp ? null : { type: 'tap', at: { x: 2.75, y: -0.3, z: 0 } };
    };
  },
};
