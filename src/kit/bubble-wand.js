// A soap bubble wand, held the way children do it: the hand in front of the
// chest, the handle upright in the fist and the ring just before the mouth.
import * as THREE from 'three';
import { group, pill, ring } from './shapes.js';

const PINK = '#f2547d';
const RING = 0.32;
const HANDLE = 0.85;
// In the person's own space: straight ahead is +z.
const BEFORE_MOUTH = 0.42;
const FIST = { x: 0.16, below: 0.98, z: 0.98 }; // the fist, seen from the mouth

/** Puts a wand in somebody's left hand. Returns it, with its `ring`. */
export function bubbleWand(person) {
  const hoop = ring(RING, 0.055, PINK, 0, RING, 0);
  const wand = group(
    hoop,
    pill(0.05, HANDLE, PINK, 0, -HANDLE / 2, 0),
    pill(0.075, 0.2, '#ffd23f', 0, -0.02, 0),
  );
  const mouth = person.head.position.clone().add(person.mouth.position);
  const centre = mouth.clone().add(new THREE.Vector3(0, -0.02, BEFORE_MOUTH));
  const fist = new THREE.Vector3(FIST.x, mouth.y - FIST.below, FIST.z);
  const up = centre.clone().sub(fist).normalize();
  wand.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  wand.position.copy(centre).addScaledVector(up, -RING);
  person.add(wand);

  const arm = person.arms[1];
  person.state.freeArms = true;
  const reach = fist.sub(arm.position);
  arm.pointTo(reach.clone().normalize());
  arm.stretch(reach.length());
  return Object.assign(wand, { ring: hoop });
}
