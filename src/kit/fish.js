// A round fish that swims to the right, modelled in tools/blender/discover.py.
import * as THREE from 'three';
import { glossy } from './materials.js';
import { part } from './models.js';
import { ball, egg, group } from './shapes.js';

export function makeFish(colour) {
  const fins = new THREE.Color(colour).offsetHSL(0.02, 0, -0.1);
  const fish = group(part('props', 'fish', colour), part('props', 'fish_fins', `#${fins.getHexString()}`));
  for (const side of [-1, 1]) {
    const eye = group(
      egg(0.17, 0.19, 0.09, '#ffffff'),
      egg(0.1, 0.125, 0.06, glossy('#1d0f0c'), 0.02, 0, side * 0.055),
      ball(0.035, '#ffffff', 0.05, 0.05, side * 0.105),
    );
    eye.position.set(0.46, 0.13, side * 0.335);
    eye.rotation.y = side * 0.35;
    fish.add(eye);
  }
  return fish;
}
