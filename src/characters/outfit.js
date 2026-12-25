// Things people wear: glasses and Kina's bucket hat.
import { glossy } from '../kit/materials.js';
import { group, ring, rope } from '../kit/shapes.js';
import { part } from '../kit/models.js';

export const bucketHat = () => group(part('props', 'hat_ember'));

export function glasses(colour = '#5b4636', withArms = true) {
  const g = group();
  const m = glossy(colour);
  for (const side of [-1, 1]) {
    g.add(ring(0.25, 0.026, m, side * 0.37, 0, 0));
    if (withArms)
      g.add(
        rope(
          [
            [side * 0.62, 0.02, -0.02],
            [side * 0.93, 0.03, -0.35],
            [side * 1.05, 0.03, -0.9],
          ],
          0.022,
          m,
        ),
      );
  }
  g.add(
    rope(
      [
        [-0.12, 0.04, 0],
        [0, 0.07, 0.03],
        [0.12, 0.04, 0],
      ],
      0.024,
      m,
    ),
  );
  g.position.set(0, -0.12, 0.96);
  return g;
}

export function addAccessories(spec, { head }) {
  if (spec.glasses) head.add(glasses(spec.glasses, !spec.hijab));
  if (spec.hat) {
    const hat = bucketHat();
    hat.position.set(0, 0.42, -0.05);
    hat.rotation.x = -0.16;
    hat.scale.setScalar(1.17);
    head.add(hat);
    if (head.userData.topCurls) head.userData.topCurls.visible = false;
    head.userData.hat = hat;
  }
}
