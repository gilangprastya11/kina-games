// Make-up: carry each tool to the face and see what it does.
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { ball, box, egg, group, pill, tube, puffy, heartShape } from '../kit/shapes.js';
import { glossy, toy } from '../kit/materials.js';
import { flower, stool } from '../kit/nature.js';
import { glasses } from '../characters/outfit.js';

const COLOURS = {
  lips: ['#e0244e', '#ff5fa2', '#b0369a', '#ff6b4a'],
  blush: ['#ff6f91', '#ff9a5c', '#e86fd0'],
  lid: ['#8f7bff', '#35b8e8', '#ff8ac2', '#4ecb9a'],
};
const PEOPLE = ['mamah', 'kina', 'ayah', 'raline', 'bubu', 'uti'];

const lipstick = (c) =>
  group(
    tube(0.24, 0.24, 0.6, glossy('#2b2a45'), 0, -0.3, 0),
    tube(0.2, 0.2, 0.25, '#f3c14b', 0, 0.1, 0),
    pill(0.15, 0.24, glossy(c), 0, 0.4, 0),
  );
const brush = (c) =>
  group(
    pill(0.09, 0.8, '#f4b13e', 0, -0.35, 0),
    tube(0.15, 0.1, 0.18, '#d8d8e2', 0, 0.2, 0),
    egg(0.27, 0.32, 0.2, toy(c, { rough: 0.95 }), 0, 0.5, 0),
  );
const palette = (c) =>
  group(
    box(1, 0.72, 0.18, '#ffffff', 0, 0, 0, 0.12),
    ball(0.22, glossy(c), -0.22, 0, 0.07),
    ball(0.22, glossy('#ffd23f'), 0.24, 0, 0.07),
  );

export default {
  id: 'salon',
  title: 'Salon cantik',
  say: 'Ayo dandan!',
  place: 'salon',
  sky: ['#e3c8ff', '#ffeaf4'],
  mat: '#d5b3ff',
  tune: 'joy',
  icon() {
    const l = lipstick('#e0244e');
    l.rotation.z = 0.3;
    l.position.x = -0.45;
    const b = brush('#ff6f91');
    b.rotation.z = -0.35;
    b.position.x = 0.4;
    return group(l, b);
  },

  start(play) {
    play.frame({ w: 7, h: 9.6, y: -0.6 });
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    let round = 0;
    let person;
    let tools = [];

    const table = play.add(box(60, 0.4, 3.6, '#fff3f8', 0, -5.1, 1, 0.15));
    table.receiveShadow = true;

    const next = () => {
      const id = PEOPLE[round++ % PEOPLE.length];
      person = member(id);
      const s = 1.72 / (person.spec.size ?? 1);
      person.scale.setScalar(s);
      play.add(person, 0, -person.head.position.y * s + 1.15, 0);
      person.add(stool('#b98cf0'));
      play.popIn(person, 0, s);

      const c = { lips: pick(COLOURS.lips), blush: pick(COLOURS.blush), lid: pick(COLOURS.lid) };
      const covered = Boolean(person.spec.hijab);
      tools = [
        { toy: lipstick(c.lips), at: () => person.mouth, use: () => lips(c.lips) },
        { toy: brush(c.blush), at: () => person.cheeks[1], use: () => cheeks(c.blush) },
        { toy: palette(c.lid), at: () => person.eyes[0], use: () => lids(c.lid) },
        { toy: flower('#ff7fb0', '#ffd23f', 0.01), at: () => person.brows[1], use: () => bloom(covered) },
      ];
      if (!person.spec.glasses)
        tools.push({ toy: glasses('#f2547d', false), at: () => person.nose, use: wearGlasses });

      const step = 6.4 / tools.length;
      tools.forEach((t, i) => {
        const x = (i - (tools.length - 1) / 2) * step;
        t.home = new THREE.Vector3(x, -3.75, 1.8);
        play.add(t.toy, t.home.x, t.home.y, t.home.z);
        play.popIn(t.toy, 0.2 + i * 0.08, t.toy.scale.x * 1.15);
        play.draggable(t.toy, {
          z: 1.8,
          lift: 0.8,
          start: () => play.sfx.pop(1.2),
          move: () => near(t),
          end: () => near(t) || play.tw.to(t.toy.position, { ...t.home }, 0.35, 'outBack'),
        });
      });
    };

    const near = (t) => {
      if (t.done) return true;
      const goal = t.at().getWorldPosition(new THREE.Vector3());
      if (Math.hypot(goal.x - t.toy.position.x, goal.y - t.toy.position.y) > 0.95) return false;
      t.done = true;
      t.toy.userData.held = false;
      play.sfx.twinkle();
      t.use();
      person.setMood('happy');
      play.tw.wait(0.7).then(() => person.relax());
      play.fx.burst(goal.setZ(2.6), { count: 12, speed: 3, size: 0.24, gravity: 2 });
      play.remove(t.toy);
      if (tools.every((x) => x.done)) finish();
      return true;
    };

    const paint = (part) => (c) => {
      person.makeUp({ [part]: c });
      play.squash(person.head, 0.06);
    };
    const lips = paint('lips');
    const cheeks = paint('blush');
    const lids = paint('lids');
    const bloom = (covered) => {
      const f = flower('#ff7fb0', '#ffd23f', 0.01);
      f.position.set(0.72, 0.72, covered ? 0.68 : 0.6);
      f.rotation.set(-0.4, 0.6, -0.3);
      person.head.add(f);
      play.popIn(f, 0, 1.15);
    };
    const wearGlasses = () => {
      const g = glasses('#f2547d', !person.spec.hijab);
      const hearts = [-1, 1].map((s) => puffy(heartShape(0.12), 0.02, '#ffd23f', s * 0.36, 0.3, 0, 0.02));
      g.add(...hearts);
      person.head.add(g);
      play.popIn(g, 0, 1);
    };

    const finish = async () => {
      await play.tw.wait(0.7);
      person.setMood('happy');
      play.tw.to(person.rotation, { y: Math.PI * 2 }, 1.2, 'inOut');
      await play.win('Cantik sekali!');
      play.input.clear();
      await play.remove(person);
      next();
    };

    next();
    play.hint = () => {
      const t = tools.find((x) => !x.done);
      return t && { type: 'drag', at: t.toy, to: t.at() };
    };
  },
};
