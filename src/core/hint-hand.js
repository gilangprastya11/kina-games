// A see-through hand that shows what to do when nothing has been touched
// for a while. It never blocks play.
import * as THREE from 'three';
import { toy } from '../kit/materials.js';
import { group } from '../kit/shapes.js';
import { part } from '../kit/models.js';

export class HintHand {
  constructor(stage) {
    this.stage = stage;
    this.hand = group();
    this.hand.rotation.z = 0.35;
    this.hand.visible = false;
    this.time = 0;
    stage.scene.add(this.hand);
  }

  /** The models are loaded after the stage, so the hand is made when first needed. */
  make() {
    const paint = (colour) =>
      toy(colour, { own: true, transparent: true, opacity: 0, rim: 0.25, rough: 0.6 });
    const glove = part('props', 'pointer');
    const cuff = part('props', 'cuff');
    if (!glove || !cuff) return; // Still on its way.
    glove.material = paint('#ffffff');
    cuff.material = paint('#ff6f91');
    this.materials = [glove.material, cuff.material];
    // Always in front of everything, without looking through itself.
    glove.onBeforeRender = (renderer) => renderer.clearDepth();
    glove.renderOrder = 50;
    cuff.renderOrder = 51;
    for (const o of [glove, cuff]) o.castShadow = o.receiveShadow = false;
    this.hand.add(glove, cuff);
  }

  fade(k) {
    for (const m of this.materials) m.opacity = k;
  }

  hide() {
    this.hand.visible = false;
    this.time = 0;
  }

  update(dt, hint) {
    if (!hint?.at) {
      if (this.hand.visible) this.hide();
      return;
    }
    if (!this.materials) this.make();
    if (!this.materials) return;
    this.time += dt;
    const cycle = (this.time % 2) / 2;
    const from = position(hint.at);
    const to = hint.to ? position(hint.to) : from;
    const move = hint.type === 'drag' ? THREE.MathUtils.smoothstep(cycle, 0.2, 0.8) : 0;
    const press =
      hint.type === 'drag' ? 0 : Math.max(0, Math.sin(cycle * Math.PI * (hint.type === 'hold' ? 1 : 4)));
    this.hand.position.lerpVectors(from, to, move);
    this.hand.position.z += 1.1;
    this.hand.scale.setScalar((this.stage.box.h / 9) * (1 - press * 0.14));
    this.hand.visible = true;
    this.fade(Math.min(1, cycle * 6, (1 - cycle) * 6));
  }
}

export function position(target) {
  if (target.isVector3) return target.clone();
  if (target.isObject3D) return target.getWorldPosition(new THREE.Vector3());
  return new THREE.Vector3(target.x, target.y, target.z ?? 0);
}
