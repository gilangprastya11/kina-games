// Paints over the colours that a clay model carries, like make-up.
import * as THREE from 'three';

/** Give a mesh its own colours, so they can be repainted. */
export function repaint(object, fn) {
  if (!object.geometry.userData.repainted) {
    object.geometry = object.geometry.clone();
    object.geometry.userData = { repainted: true };
    object.geometry.userData.first = object.geometry.attributes.color.clone();
  }
  const { attributes, userData } = object.geometry;
  const [from, to, p] = [userData.first, attributes.color, attributes.position];
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  object.updateMatrix();
  for (let i = 0; i < p.count; i++) {
    c.setRGB(from.getX(i), from.getY(i), from.getZ(i));
    fn(c, v.fromBufferAttribute(p, i).applyMatrix4(object.matrix));
    to.setXYZ(i, c.r, c.g, c.b);
  }
  to.needsUpdate = true;
}
