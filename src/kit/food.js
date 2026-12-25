// Toy food, modelled in tools/blender/food.py.
import * as THREE from 'three';
import { glossy } from './materials.js';
import { group, lathe, mesh } from './shapes.js';
import { part, partNames } from './models.js';

export const FOOD = [
  'apel',
  'pisang',
  'wortel',
  'brokoli',
  'stroberi',
  'donat',
  'esKrim',
  'telur',
  'nasi',
  'keju',
  'susu',
];

export const makeFood = (kind, size = 1) => {
  const f = group(part('food', kind));
  f.scale.setScalar(size);
  f.userData.kind = kind;
  return f;
};

/** One bumpy broccoli top. */
export function floret(r, x = 0, y = 0, z = 0) {
  const g = group(part('food', 'floret'));
  g.scale.setScalar(r / 0.25);
  g.position.set(x, y, z);
  return g;
}

/** Half-moon watermelon slice that comes apart in bites. */
export function watermelon(radius = 1.6) {
  const g = group();
  const inside = group();
  inside.scale.setScalar(radius / 1.6);
  g.add(inside);
  const bites = [];
  for (const key of partNames('food').filter((k) => k.startsWith('melon_'))) {
    const o = part('food', key);
    inside.add(o);
    const [, row, col] = key.split('_').map(Number);
    if (key === 'melon_rind') continue;
    o.userData = { row, col };
    bites.push(o);
  }
  return Object.assign(g, { bites });
}

export const plate = (r = 1.6, colour = '#ffffff') =>
  group(
    lathe(
      [
        [0, 0],
        [r * 0.7, 0.01],
        [r, 0.16],
        [r * 1.02, 0.2],
        [r * 0.98, 0.2],
        [r * 0.68, 0.07],
        [0, 0.06],
      ],
      glossy(colour),
    ),
    mesh(new THREE.TorusGeometry(r * 0.99, 0.035, 10, 60).rotateX(Math.PI / 2), '#8fc7f5', 0, 0.2, 0),
  );
