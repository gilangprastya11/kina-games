// Round toy animals, modelled in tools/blender/animals.py. They stand on y = 0
// and look towards the camera; here they get eyes, breath and wagging ears.
import * as THREE from 'three';
import { glossy, toy } from './materials.js';
import { egg, group, rope } from './shapes.js';
import { part, partNames } from './models.js';

// Where the eyes sit on each head: x, y, z and size.
const EYES = {
  sapi: [0.2, 0.12, 0.415, 1],
  kucing: [0.225, 0.045, 0.415, 1.15],
  ayam: [0.17, 0.08, 0.3, 0.8],
  anakAyam: [0.15, 0.07, 0.285, 0.8],
  bebek: [0.19, 0.1, 0.355, 0.95],
  domba: [0.14, 0.05, 0.31, 0.85],
  gajah: [0.27, 0.12, 0.555, 1.1],
  jago: [0.17, 0.08, 0.3, 0.8],
  dino: [0.27, 0.16, 0.415, 1.25],
};

export const ANIMALS = ['sapi', 'kucing', 'ayam', 'bebek', 'domba', 'gajah'];

let bead;
let shine;

/** Shiny bead eyes; closed they become a little curved line. */
function eyes([x, y, z, s]) {
  bead ??= glossy('#1d0f0c', { rough: 0.08 });
  shine ??= Object.assign(new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), {
    userData: { shared: true },
  });
  return [-1, 1].map((side) => {
    const open = group(
      egg(0.092 * s, 0.118 * s, 0.055, bead),
      egg(0.034 * s, 0.04 * s, 0.012, shine, -0.028 * s, 0.045 * s, 0.048),
      egg(0.015 * s, 0.018 * s, 0.01, shine, 0.032 * s, -0.045 * s, 0.047),
    );
    const w = 0.09 * s;
    const shut = rope(
      [
        [-w, 0.01, 0],
        [0, -0.045 * s, 0.025],
        [w, 0.01, 0],
      ],
      0.017 * s,
      toy('#2a1613'),
    );
    shut.visible = false;
    const eye = group(open, shut);
    eye.position.set(side * x, y, z);
    eye.rotation.y = side * Math.atan2(x, z) * 0.7;
    eye.close = (on) => {
      open.visible = !on;
      shut.visible = on;
    };
    return eye;
  });
}

export function makeAnimal(kind) {
  const pieces = Object.fromEntries(partNames(kind).map((key) => [key, part(kind, key)]));
  /** A group at the piece's place, so it turns around its own middle. */
  const holder = (piece) => {
    const g = group(piece);
    g.position.copy(piece.position);
    piece.position.set(0, 0, 0);
    return g;
  };
  const body = holder(pieces.body);
  const head = holder(pieces.head);
  const lids = eyes(EYES[kind]);
  head.add(...lids);
  const ears = ['ear_l', 'ear_r'].filter((k) => pieces[k]).map((k) => holder(pieces[k]));
  for (const ear of ears) {
    ear.position.sub(head.position);
    head.add(ear);
  }
  const legs = group(pieces.legs);
  const a = group(body, head, legs);
  let t = Math.random() * 9;
  let blink = 2;
  return Object.assign(a, {
    body,
    head,
    legs,
    kind,
    shutEyes: false,
    animate(dt) {
      t += dt;
      blink -= dt;
      if (blink < 0) blink = 2 + Math.random() * 3;
      lids.forEach((e) => e.close(a.shutEyes || blink < 0.12));
      head.rotation.z = Math.sin(t * 1.6) * 0.06;
      body.scale.y = 1 + Math.sin(t * 2.4) * 0.018;
      ears.forEach((e, i) => (e.rotation.y = (i ? -1 : 1) * (0.3 + Math.sin(t * 2.2) * 0.18)));
    },
  });
}
