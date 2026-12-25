// Simple dark eyes with a sparkle. They look around by sliding a little, and
// blink, laugh and sleep as a soft line.
import * as THREE from 'three';
import { group } from '../kit/shapes.js';

/** `pieces` are the parts of the model that belong to this eye. */
export function makeEye({ ball, shine, lash, shut, happy }) {
  const eye = group();
  const globe = group();
  eye.position.copy(ball.position);
  const centre = eye.position.clone();
  for (const p of [ball, shine, lash, shut, happy]) {
    if (!p) continue;
    p.position.sub(centre);
    p.castShadow = false;
    (p === ball || p === shine ? globe : eye).add(p);
  }
  eye.add(globe);
  const set = (mode) => {
    globe.visible = mode === 'open';
    if (lash) lash.visible = mode === 'open';
    shut.visible = mode === 'shut';
    happy.visible = mode === 'arc';
  };
  /** Look towards x, y (about -0.5 to 0.5). */
  const target = new THREE.Vector3();
  const look = (x, y, k) => globe.position.lerp(target.set(x * 0.09, y * 0.08, -Math.abs(x) * 0.02), k);
  set('open');
  return Object.assign(eye, { globe, set, look });
}
