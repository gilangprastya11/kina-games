// Bedtime: close the curtains, pull up the blanket, turn off the lamp.
import * as THREE from 'three';
import { playAmbience } from '../core/ambience.js';
import { member } from '../characters/family.js';
import { ball, box, cone, group, tube, puffy, starShape } from '../kit/shapes.js';
import { glow, toy } from '../kit/materials.js';
import { sunToy } from '../kit/nature.js';
import { makeAnimal } from '../kit/animals.js';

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
      play.add(c, side * 1.72, 3.0, -1.6);
      c.scale.x = 0.32;
      return Object.assign(c, { side, closed: false });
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

    const steps = { left: false, right: false, blanket: false, lamp: false };
    const state = { k: 1 };
    const light = () => {
      play.stage.setLight(0.22 + state.k * 0.78); // her face stays visible at night
      play.world.blend = 1 - state.k;
    };
    const dim = () => {
      const done = Object.values(steps).filter(Boolean).length;
      play.tw.to(state, { k: 1 - done * 0.25 }, 0.8, 'inOut', {
        onUpdate: light,
      });
      skyMaterial.color.set(['#9fdcff', '#ffd9a8', '#e59ab0', '#6a62b0', '#23285a'][done]);
      if (done === 3) play.tw.scale(sun, 0.001, 0.6, 'in');
      play.sfx.chime();
      kina.setMood(done < 3 ? 'smile' : 'calm');
      if (done === 4) sleep();
    };

    const pull = (c) => {
      if (c.closed) return;
      c.closed = true;
      play.sfx.whoosh();
      play.tw.to(c.scale, { x: 1 }, 0.7, 'inOut');
      play.tw.to(c.position, { x: 0 }, 0.7, 'inOut');
      steps[c.side < 0 ? 'left' : 'right'] = true;
      dim();
    };
    curtains.forEach((c) => play.on(c, { slop: 30, tap: () => pull(c) }));

    const cover = () => {
      if (steps.blanket) return;
      steps.blanket = true;
      play.sfx.paper();
      play.tw.to(blanket.position, { z: 1.15, y: 1.5 }, 0.8, 'inOut');
      dim();
    };
    play.on(blanket, { slop: 10, tap: cover });

    play.on(lamp, {
      slop: 24,
      tap: () => {
        if (steps.lamp) return;
        steps.lamp = true;
        play.sfx.tick();
        shade.emissiveIntensity = 0;
        shade.color.set('#8d7a63');
        dim();
      },
    });

    const sleep = async () => {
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
      Object.keys(steps).forEach((k) => (steps[k] = false));
      play.tw.to(state, { k: 1 }, 1, 'inOut', { onUpdate: light });
      skyMaterial.color.set('#9fdcff');
      play.tw.scale(sun, 1, 0.8, 'outBack');
      stars.forEach((s) => (s.visible = false));
      bunny.shutEyes = false;
      shade.emissiveIntensity = 0.9;
      shade.color.set('#ffd27a');
      kina.setMood('happy');
      play.say('Selamat pagi, Kina!');
      play.tw.to(blanket.position, { z: 2.2, y: 1.0 }, 0.8, 'inOut');
      curtains.forEach((c) => {
        play.tw.to(c.scale, { x: 0.32 }, 0.7, 'inOut');
        play.tw.to(c.position, { x: c.side * 1.72 }, 0.7, 'inOut').then(() => (c.closed = false));
      });
      await play.tw.wait(1);
      kina.relax();
    };

    play.tick((dt, t) =>
      stars.forEach((s, i) => s.visible && s.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.3)),
    );
    play.hint = () => {
      const c = curtains.find((x) => !x.closed && !steps[x.side < 0 ? 'left' : 'right']);
      if (c) return { type: 'tap', at: { x: c.side * 1.8, y: 3, z: -1 } };
      if (!steps.blanket) return { type: 'tap', at: blanket };
      return steps.lamp ? null : { type: 'tap', at: { x: 2.75, y: -0.3, z: 0 } };
    };
  },
};
