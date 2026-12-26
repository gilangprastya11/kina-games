// Fishing from a little boat. Every fish has its own colour, and we name it.
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { makeFish } from '../kit/fish.js';
import { glossy } from '../kit/materials.js';
import { part } from '../kit/models.js';
import { prop } from '../kit/nature.js';
import { ball, group, mesh, ring } from '../kit/shapes.js';
import { water } from '../kit/water.js';

const COLOURS = {
  Merah: '#ff5252',
  Kuning: '#ffd22e',
  Biru: '#4aa3ff',
  Hijau: '#55d06c',
  Ungu: '#ad7cf7',
  Oranye: '#ff962e',
};
const SURFACE = 1.0;
const GOAL = 5; // so many fish fill the bucket
const AT_ONCE = 4;
const CATCH = 0.75; // how near the ball has to come
const CURIOUS = 1.7; // from here a fish swims towards the ball

/** The red and white ball at the end of the line. */
function makeLure() {
  const top = mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glossy('#ee4b4b'));
  const bottom = mesh(
    new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    glossy('#ffffff'),
  );
  return group(top, bottom, ring(0.07, 0.022, '#ffd23f', 0, 0.24, 0), ball(0.03, '#ffd23f', 0, -0.21, 0));
}

export default {
  id: 'pancing',
  title: 'Pancing ikan',
  say: 'Ayo pancing ikan!',
  place: 'beach',
  sky: ['#8fdcff', '#d9f7ff'],
  mat: '#7fd8e8',
  tune: 'lamb',
  icon() {
    const big = makeFish(COLOURS.Oranye);
    big.rotation.y = -0.35;
    const small = makeFish(COLOURS.Biru);
    small.scale.setScalar(0.55);
    small.position.set(0.55, 0.85, -0.3);
    small.rotation.y = Math.PI + 0.35;
    return group(big, small);
  },

  start(play) {
    play.frame({ w: 7.4, h: 9.4, y: 0.35, tilt: 0.04 });
    play.world.horizon = 0.36; // the beach itself is under our water

    const sea = play.add(water(), 0, SURFACE, -1.6);
    // A thin sheet in front, so the fish really are under water.
    const front = play.add(water({ clear: 0.16 }), 0, SURFACE - 0.12, 1.3);
    front.renderOrder = 5;

    const boat = play.add(group(part('props', 'boat')), -1.35, SURFACE, 0);
    const kina = member('kina', { hat: true });
    play.add(kina, -0.35, -0.12, 0, boat);
    kina.rotation.y = 0.45;
    kina.state.freeArms = true;
    const arm = kina.arms[1];
    arm.pointTo(new THREE.Vector3(0.5, -0.1, 0.86).normalize());
    arm.stretch(0.62);
    const rod = play.add(group(part('props', 'rod')), 0.5, 0.78, 0.82, boat);
    rod.scale.setScalar(0.85);
    const tip = play.add(new THREE.Group(), 1.9, 1.5, 0, rod);
    const bucket = play.add(prop('bucket'), 1.3, 0.32, 0.15, boat);
    bucket.scale.setScalar(0.42);

    const lure = play.add(makeLure(), 1.4, -0.6, 0);
    const line = play.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), '#ffffff'));
    line.castShadow = false;
    const wanted = new THREE.Vector3(1.4, -0.6, 0);
    const names = Object.keys(COLOURS);
    let fishes = [];
    let made = 0;
    let caught = [];
    let busy = false;

    const hello = () => {
      const name = names[made++ % names.length];
      const f = makeFish(COLOURS[name]);
      const e = play.edges;
      const lanes = [-0.75, -2.0, -3.2];
      const way = made % 2 ? 1 : -1;
      const size = 0.62 + (made % 3) * 0.09;
      f.userData = {
        name,
        way,
        size,
        speed: 0.45 + Math.random() * 0.35,
        y: lanes[made % 3],
        phase: made * 2,
      };
      play.add(f, way > 0 ? e.left - 1 : e.right + 1, f.userData.y, 0);
      f.scale.setScalar(size);
      f.rotation.y = way > 0 ? 0 : Math.PI;
      fishes.push(f);
    };

    const swim = (f, dt, t) => {
      const u = f.userData;
      const e = play.edges;
      if (f.position.x > e.right - 0.7) u.way = -1;
      if (f.position.x < e.left + 0.7) u.way = 1;
      const gap = lure.position.clone().sub(f.position);
      const curious = !busy && gap.length() < CURIOUS;
      if (curious && Math.abs(gap.x) > 0.25) u.way = Math.sign(gap.x);
      f.position.x += u.way * u.speed * dt;
      const y = curious ? lure.position.y : u.y + Math.sin(t * 0.9 + u.phase) * 0.18;
      f.position.y += (y - f.position.y) * Math.min(1, dt * 1.5);
      const turned = u.way > 0 ? 0 : Math.PI;
      f.rotation.y += (turned + Math.sin(t * 7 + u.phase) * 0.12 - f.rotation.y) * Math.min(1, dt * 6);
      if (!busy && gap.length() < CATCH) reel(f);
    };

    /** The fish bites, comes up on the line and hops into the bucket. */
    const reel = async (f) => {
      busy = true;
      fishes = fishes.filter((x) => x !== f);
      play.sfx.bubblePop();
      play.squash(f, 0.15);
      kina.setMood('open');
      const said = play.say(`${f.userData.name}!`);
      play.root.attach(f);
      play.tw.to(f.rotation, { y: 0, z: Math.PI / 2 }, 0.3);
      const up = { x: lure.position.x, y: lure.position.y };
      const hang = () => {
        lure.position.set(up.x, up.y, 0);
        f.position.set(up.x, up.y - 0.75 * f.userData.size - 0.15, 0);
      };
      const end = tip.getWorldPosition(new THREE.Vector3());
      await play.tw.to(up, { x: end.x, y: SURFACE + 1.3 }, 0.9, 'inOut', { onUpdate: hang });
      play.sfx.splash();
      play.fx.burst(
        { x: end.x, y: SURFACE, z: 0.8 },
        { shape: 'ball', count: 14, speed: 3, up: 2, size: 0.12, colours: ['#ffffff', '#a8ecff'] },
      );
      const n = caught.length;
      const seat = bucket.getWorldPosition(new THREE.Vector3());
      const x = seat.x + (n - (GOAL - 1) / 2) * 0.13;
      play.tw.to(f.position, { x, z: seat.z + (n % 2) * 0.12 }, 0.5, 'inOut');
      play.tw.scale(f, 0.3, 0.5, 'inOut');
      await play.tw.to(f.position, { y: seat.y + 1.5 }, 0.22);
      await play.tw.to(f.position, { y: seat.y + 0.42 }, 0.28, 'in');
      play.sfx.drop();
      boat.attach(f);
      caught.push(f);
      kina.setMood('happy');
      wanted.set(1.4, -0.6, 0);
      await said;
      if (caught.length === GOAL) {
        await play.win('Ikannya banyak!');
        await free();
      }
      kina.relax();
      busy = false;
    };

    /** Every fish hops back into the sea. */
    const free = async () => {
      await Promise.all(
        caught.map(async (f, i) => {
          await play.tw.wait(i * 0.12);
          play.root.attach(f);
          play.tw.to(f.position, { x: f.position.x + 1.4 + i * 0.25 }, 0.8, 'linear');
          await play.tw.to(f.position, { y: f.position.y + 0.8 }, 0.3);
          await play.tw.to(f.position, { y: SURFACE - 1 }, 0.45, 'in');
          play.sfx.splash();
          play.remove(f, 0.15);
        }),
      );
      caught = [];
    };

    const aim = (p) => {
      const at = p.at(0);
      const e = play.edges;
      wanted.set(
        Math.max(e.left + 0.4, Math.min(e.right - 0.4, at.x)),
        Math.max(e.bottom + 0.4, Math.min(SURFACE - 0.5, at.y)),
        0,
      );
    };
    play.any({ down: aim, move: aim });

    const end = new THREE.Vector3();
    const upright = new THREE.Vector3(0, 1, 0);
    play.tick((dt, t) => {
      sea.flow(t);
      front.flow(t + 2);
      boat.position.y = SURFACE + Math.sin(t * 1.3) * 0.06;
      boat.rotation.z = Math.sin(t * 1.1) * 0.025;
      while (fishes.length < AT_ONCE) hello();
      if (!busy) lure.position.lerp(wanted, Math.min(1, dt * 12));
      for (const f of [...fishes]) swim(f, dt, t);
      tip.getWorldPosition(end);
      const ring_ = lure.position.clone().setY(lure.position.y + 0.3);
      line.position.lerpVectors(end, ring_, 0.5);
      line.scale.y = end.distanceTo(ring_);
      line.quaternion.setFromUnitVectors(upright, end.clone().sub(ring_).normalize());
      const look = busy ? 0.1 : lure.position.y * 0.12;
      kina.lookAtPoint(0.2, look);
    });
    play.hint = () => {
      if (busy) return null;
      const e = play.edges;
      const near = fishes
        .filter((f) => f.position.x > e.left + 0.6 && f.position.x < e.right - 0.6)
        .sort((a, b) => a.position.distanceTo(lure.position) - b.position.distanceTo(lure.position))[0];
      return near && { type: 'drag', at: lure, to: near };
    };
  },
};
