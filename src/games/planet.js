// The solar system as a toy mobile. Every planet has a face and a name.
import * as THREE from 'three';
import { bell } from '../core/sfx.js';
import { ball, group, mesh, ring } from '../kit/shapes.js';
import { glossy, toy } from '../kit/materials.js';
import { sunToy } from '../kit/nature.js';

const PLANETS = [
  { name: 'Merkurius', r: 0.3, c: ['#c9b8a6', '#a8937e'] },
  { name: 'Venus', r: 0.4, c: ['#ffd08a', '#f2a95c'] },
  { name: 'Bumi', r: 0.44, c: ['#3fa9f5', '#5cc46a'], land: true },
  { name: 'Mars', r: 0.36, c: ['#f0764a', '#c9502f'] },
  { name: 'Jupiter', r: 0.72, c: ['#f0c090', '#d98f5c'], stripes: true },
  { name: 'Saturnus', r: 0.58, c: ['#ffe0a0', '#e8b866'], stripes: true, ring: '#f5cf8e' },
  { name: 'Uranus', r: 0.5, c: ['#9be8e4', '#76cfd0'], ring: '#d6fbfa' },
  { name: 'Neptunus', r: 0.5, c: ['#4f74f0', '#3452c4'] },
];

function skin({ c, stripes, land }) {
  const k = document.createElement('canvas');
  k.width = 256;
  k.height = 128;
  const g = k.getContext('2d');
  g.fillStyle = c[0];
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = c[1];
  if (stripes) [18, 46, 70, 98].forEach((y, i) => g.fillRect(0, y, 256, 9 + (i % 2) * 7));
  else {
    for (let i = 0; i < (land ? 9 : 14); i++) {
      g.beginPath();
      g.ellipse((i * 67) % 256, 20 + ((i * 41) % 90), land ? 24 : 9, land ? 13 : 8, i, 0, 7);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(k);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function planet(p) {
  const globe = mesh(new THREE.SphereGeometry(p.r, 32, 24), toy('#ffffff', { map: skin(p), rough: 0.6 }));
  const face = group();
  for (const s of [-1, 1]) {
    face.add(ball(p.r * 0.13, glossy('#24161a'), s * p.r * 0.32, p.r * 0.08, p.r * 0.92));
    face.add(
      ball(
        p.r * 0.045,
        toy('#ffffff', { emissive: '#ffffff' }),
        s * p.r * 0.32 + p.r * 0.04,
        p.r * 0.14,
        p.r * 1.03,
      ),
    );
  }
  const smile = ring(p.r * 0.17, p.r * 0.035, '#7a2440', 0, -p.r * 0.12, p.r * 0.97, Math.PI);
  smile.rotation.z = Math.PI;
  face.add(smile);
  const g = group(globe, face);
  if (p.ring) {
    const o = mesh(new THREE.TorusGeometry(p.r * 1.6, p.r * 0.17, 8, 56), p.ring);
    o.scale.z = 0.25;
    o.rotation.x = Math.PI / 2 - 0.35;
    o.rotation.y = 0.25;
    g.add(o);
  }
  return Object.assign(g, { globe });
}

export default {
  id: 'planet',
  title: 'Teman planet',
  say: 'Halo, planet!',
  place: 'space',
  sky: ['#141a45', '#3b2f78'],
  mat: '#7f7ad6',
  tune: 'twinkle',
  icon: () => {
    const p = planet({ ...PLANETS[5], r: 0.9 });
    p.rotation.z = 0.2;
    return group(p);
  },

  start(play) {
    const tall = play.portrait;
    play.frame({ w: tall ? 7.8 : 13, h: tall ? 11.5 : 7.6 });
    play.stage.setLight(0.85);
    const sun = play.add(sunToy(0.8));
    play.on(sun, { slop: 10, tap: () => (play.say('Matahari'), play.sfx.chime(), play.squash(sun, 0.2)) });

    // Two rings of four, so every planet stays big enough for a small finger.
    const list = PLANETS.map((p, i) => {
      const inner = i < 4;
      const orbit = inner ? [2.05, 1.95] : tall ? [2.75, 4.5] : [4.6, 2.85];
      const o = play.add(planet(p));
      o.scale.setScalar(1.15);
      o.userData = {
        ...p,
        orbit,
        angle: (i % 4) * (Math.PI / 2) + (inner ? 0.3 : 0.85),
        met: false,
        k: 0,
        note: [72, 74, 76, 77, 79, 81, 83, 84][i],
      };
      play.on(o, { r: p.r * 1.15, slop: 26, tap: () => greet(o) });
      return o;
    });
    for (const [a, b] of [[2.05, 1.95], list[4].userData.orbit]) {
      const path = mesh(new THREE.TorusGeometry(1, 0.008, 6, 90), toy('#8f8be0', { rim: 0 }));
      path.scale.set(a, b, 1);
      path.castShadow = false;
      play.add(path, 0, 0, -0.6);
    }

    const greet = async (o) => {
      const u = o.userData;
      if (u.k > 0) return;
      u.met = true;
      play.say(u.name);
      bell(u.note, { volume: 0.35 });
      play.tw.to(o.globe.rotation, { y: o.globe.rotation.y + Math.PI * 3 }, 1.6);
      play.fx.burst(o.position, { count: 10, speed: 3, size: 0.2, gravity: 0, colours: ['#fff2b8', ...u.c] });
      await play.tw.to(u, { k: 1 }, 0.4, 'outBack');
      await play.tw.wait(0.9);
      await play.tw.to(u, { k: 0 }, 0.4, 'inOut');
      if (!list.every((x) => x.userData.met)) return;
      list.forEach((x) => (x.userData.met = false));
      play.win('Halo semua planet!');
    };

    play.tick((dt, t) => {
      sun.rotation.z += dt * 0.25;
      for (const o of list) {
        const u = o.userData;
        u.angle += dt * 0.13 * (1 - u.k) * (u.orbit[0] < 2.1 ? -1 : 1);
        o.position.set(Math.cos(u.angle) * u.orbit[0], Math.sin(u.angle) * u.orbit[1], u.k * 2.2);
        o.globe.rotation.y += dt * 0.4;
        o.rotation.z = Math.sin(t * 1.5 + u.note) * 0.12;
        o.scale.setScalar(1.15 + u.k * 0.5 + (u.met ? 0.08 : 0));
      }
    });
    play.hint = () => {
      const o = list.find((x) => !x.userData.met);
      return o && list.every((x) => x.userData.k === 0) && { type: 'tap', at: o };
    };
  },
};
