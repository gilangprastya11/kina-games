// Clay pieces that bend with the arms, like sleeves.
import * as THREE from 'three';
import { part } from './models.js';

/**
 * A piece that bends with the arms. The model keeps in its texture coordinates
 * how much every point belongs to the right and to the left arm.
 * `bones` are the body, the right arm, the left arm and both hands, in the pose
 * of the model.
 */
export function bendingPart(name, key, bones) {
  const still = part(name, key);
  const { geometry } = still;
  bones[0].add(still);
  still.updateWorldMatrix(true, false);
  if (!geometry.attributes.skinIndex) {
    const share = geometry.attributes.uv;
    const at = new THREE.Vector3();
    const index = new Uint8Array(share.count * 4);
    const weight = new Float32Array(share.count * 4);
    for (let i = 0; i < share.count; i++) {
      const right = share.getX(i);
      const left = share.getY(i);
      index.set([0, 1, 2, 0], i * 4);
      weight.set([Math.max(0, 1 - right - left), right, left, 0], i * 4);
      if (key !== 'hands') continue;
      // From inside the sleeve to the wrist, the bare arm follows the hand more and more.
      const side = right > left ? 1 : 2;
      still.getVertexPosition(i, at).applyMatrix4(still.matrixWorld);
      const along = -bones[side].worldToLocal(at).y;
      const k = THREE.MathUtils.clamp((along - 0.2) / 0.24, 0, 1);
      index.set([side, side + 2, 0, 0], i * 4);
      weight.set([1 - k, k, 0, 0], i * 4);
    }
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  }
  still.removeFromParent();
  const o = new THREE.SkinnedMesh(geometry, still.material);
  o.position.copy(still.position);
  o.quaternion.copy(still.quaternion);
  o.scale.copy(still.scale);
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  o.name = key;
  bones[0].add(o);
  o.updateWorldMatrix(true, false);
  o.bind(new THREE.Skeleton(bones));
  return o;
}
