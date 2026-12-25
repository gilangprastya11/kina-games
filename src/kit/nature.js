// Scenery and garden things, modelled in tools/blender/props.py.
import * as THREE from 'three';
import { toy } from './materials.js';
import { ball, cone, group, lathe } from './shapes.js';
import { part } from './models.js';

/** A piece from the props file, wrapped so it can be moved and scaled freely. */
export const prop = (key, tint) => group(part('props', key, tint));

export function cloud(s = 1) {
  const g = prop('cloud');
  g.scale.setScalar(s);
  g.traverse((o) => (o.castShadow = false));
  return g;
}

export function flower(colour = '#ff7fb0', middle = '#ffd23f', stem = 0.8) {
  const head = group(part('props', 'petals', colour), part('props', 'heart', middle));
  head.position.y = stem;
  const g = group(head);
  if (stem > 0.1) {
    const stalk = part('props', 'stem');
    stalk.scale.y *= stem;
    stalk.position.y *= stem;
    stalk.position.z = -0.03;
    const leaves = part('props', 'sprig');
    leaves.position.y += stem * 0.15;
    g.add(stalk, leaves);
  }
  return Object.assign(g, { head });
}

export function tree(s = 1) {
  const g = prop('tree');
  g.scale.setScalar(s);
  return g;
}

export function bush(tint = '#ffffff', s = 1) {
  const g = prop('bush', tint);
  g.scale.setScalar(s);
  return g;
}

export function sunToy(r = 0.8) {
  const g = group(ball(r, toy('#ffd23f', { emissive: '#ffb300', emissiveIntensity: 0.55 })));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const ray = cone(r * 0.16, r * 0.42, '#ffb52e', Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, 0);
    ray.rotation.z = a - Math.PI / 2;
    g.add(ray);
  }
  return g;
}

/** Soft round stool to stand on; its top is at y = 0. */
export function stool(colour = '#ffd166') {
  const side = [
    [0, -0.5],
    [0.62, -0.5],
    [0.74, -0.4],
    [0.76, -0.25],
    [0.74, -0.1],
    [0.62, 0],
    [0, 0],
  ];
  return group(
    lathe(side, toy(colour, { rough: 0.8 })),
    lathe(
      side.map(([r, y]) => [r * 1.015, y * 0.16 - 0.21]),
      '#ffffff',
    ),
  );
}

/** Woven basket, open at the top. */
export function basket(r = 1.65, colour = '#63b6e8') {
  const g = prop('basket', colour);
  g.children[0].material.side = THREE.DoubleSide;
  g.scale.setScalar(r / 1.65);
  return g;
}
