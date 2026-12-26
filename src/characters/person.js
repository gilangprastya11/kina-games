// The family, made of clay in Blender (tools/blender/people.py) and brought to
// life here. Heads are one unit in radius; a child stands about 3.2 units tall.
import * as THREE from 'three';
import { group } from '../kit/shapes.js';
import { bendingPart } from '../kit/bending.js';
import { clay } from '../kit/clay.js';
import { part, partNames } from '../kit/models.js';
import { repaint } from '../kit/repaint.js';
import { makeEye } from './eyes.js';
import { addAccessories } from './outfit.js';

const MOODS = {
  smile: { mouth: 'smile', eyes: 'open' },
  open: { mouth: 'open', eyes: 'open' },
  happy: { mouth: 'open', eyes: 'arc' },
  chew: { mouth: 'flat', eyes: 'arc' },
  sleep: { mouth: 'flat', eyes: 'shut' },
  sad: { mouth: 'sad', eyes: 'open' },
  kiss: { mouth: 'kiss', eyes: 'arc' },
  calm: { mouth: 'flat', eyes: 'open' },
};

// These are enough for a good shadow; thin strands would cost too much.
const SOLID = new Set(['skull', 'hair_base', 'hair_low', 'hat', 'legs', 'shoes', 'nose']);
const BENDING = ['body', 'hands'];
const ON_BODY = new Set(['star', 'buttons', 'neck', 'legs', 'shoes', 'soles']);
const ARM_OUT = 1.25; // how the arms were modelled, see tools/blender/clothes.py
const ARM_REST = 0.5;
const HAND = 0.5; // from the shoulder to the hand

/** An invisible helper at a spot on the face, for touching and aiming. */
function spot(head, x, y, z) {
  const o = group();
  o.position.set(x, y, z);
  head.add(o);
  return o;
}

export function makePerson(spec) {
  const id = spec.id;
  const height = spec.bodyHeight;
  const person = group();
  const body = group();
  const head = group();
  head.position.y = height + 0.92;
  person.add(body, head);
  person.scale.setScalar(spec.size ?? 1);

  const p = {};
  for (const key of partNames(id)) {
    if (BENDING.includes(key)) continue;
    const o = part(id, key);
    p[key] = o;
    if (!SOLID.has(key)) o.castShadow = false;
    if (ON_BODY.has(key)) body.add(o);
    else {
      o.position.y -= head.position.y;
      head.add(o);
    }
  }

  // The shirt and the arms are one piece that bends at the shoulders.
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Bone();
    arm.position.set(side * 0.35 * (spec.width ?? 1), height - 0.21, 0);
    arm.rotation.z = side * ARM_OUT;
    const modelled = arm.quaternion.clone();
    const outward = new THREE.Vector3(0, -1, 0).applyQuaternion(modelled);
    /** Aim the arm along a unit vector, without twisting the sleeve. */
    arm.pointTo = (way) => arm.quaternion.setFromUnitVectors(outward, way).multiply(modelled);
    arm.hand = spot(arm, 0, -0.52, 0.02);
    // The hand has its own bone, so an arm can grow out of its sleeve.
    arm.palm = new THREE.Bone();
    arm.palm.position.y = -HAND;
    arm.add(arm.palm);
    body.add(arm);
    /** Make the arm this long, like rubber. The sleeve keeps its shape. */
    arm.stretch = (length) => (arm.palm.position.y = -length);
    return arm;
  });
  body.updateWorldMatrix(true, true);
  for (const key of BENDING)
    p[key] = bendingPart(id, key, [body, arms[1], arms[0], arms[1].palm, arms[0].palm]);
  arms.forEach((arm, i) => (arm.rotation.z = (i ? 1 : -1) * ARM_REST));

  const eyes = [-1, 1].map((side) => {
    const t = side < 0 ? '_l' : '_r';
    const eye = makeEye({
      ball: p['eye' + t],
      shine: p['shine' + t],
      lash: p['lash' + t],
      shut: p['shut' + t],
      happy: p['happy' + t],
    });
    head.add(eye);
    return eye;
  });
  const mouth = group();
  const mouthY = spec.mouthY ?? -0.47;
  mouth.position.set(0, mouthY, 0.9);
  head.add(mouth);
  const faces = {};
  for (const mood of ['smile', 'open', 'flat', 'sad', 'kiss']) faces[mood] = p['mouth_' + mood];

  // The nose turns and squashes around its own middle.
  const nose = group();
  nose.position.copy(p.nose.position);
  p.nose.position.set(0, 0, 0);
  nose.add(p.nose);
  head.add(nose);

  const parts = {
    head,
    skull: p.skull,
    eyes,
    brows: [p.brow_l, p.brow_r],
    nose,
    mouth: Object.assign(mouth, { faces, lips: { closed: p.lips_closed, open: p.lips_open } }),
    cheeks: [-1, 1].map((s) => spot(head, s * 0.6, -0.4, 0.68)),
    ears: [-1, 1].map((s) => Object.assign(spot(head, s * 1.05, -0.16, 0), { visible: !spec.hijab })),
    body,
    star: p.star,
    arms,
  };
  // Kina's hair on top and her bow are tucked away under a hat.
  if (p.hair_top) {
    const top = group(p.hair_top, p.hair_top_bow);
    head.add(top);
    head.userData.topCurls = top;
  }
  addAccessories(spec, parts);

  /** Lipstick and eye shadow are ready-made shapes; blush is painted on the skin. */
  const shades = [p.shade_l, p.shade_r];
  for (const o of [...shades, p.lips_closed, p.lips_open]) o.visible = false;
  function makeUp({ lips, lids, blush }) {
    if (lips) {
      for (const o of [p.lips_closed, p.lips_open]) o.material = clay('skin', lips);
      faces.kiss.material = clay('skin', lips);
      mouth.painted = true;
      parts.showMouth();
    }
    if (lids)
      for (const o of shades) {
        o.material = clay('skin', lids);
        o.visible = true;
      }
    if (blush) {
      const colour = new THREE.Color(blush);
      repaint(p.skull, (c, v) => {
        const d = Math.hypot(Math.abs(v.x) - 0.6, v.y + 0.4, v.z - 0.68) / 0.3;
        const t = Math.max(0, 1 - d);
        c.lerp(colour, Math.min(1, t * 1.8) * 0.85);
      });
    }
  }
  parts.showMouth = (name = mouth.now) => {
    mouth.now = name;
    for (const [k, o] of Object.entries(faces)) o.visible = k === name;
    p.lips_open.visible = !!mouth.painted && name === 'open';
    p.lips_closed.visible = !!mouth.painted && ['smile', 'flat', 'sad'].includes(name);
  };

  return Object.assign(person, parts, animator(parts, spec.rest ?? 'smile'), {
    spec,
    makeUp,
    headY: head.position.y * (spec.size ?? 1),
  });
}

function animator({ head, eyes, showMouth, arms, body, mouth }, rest) {
  let nextBlink = 1 + Math.random() * 3;
  let time = Math.random() * 10;
  let chewing = 0;
  const headAt = head.position.y;
  const armRest = arms.map((a) => a.rotation.z);
  const armAt = arms[1].position.clone();
  const WAVE_FROM = armAt.clone().add({ x: 0.06, y: 0, z: 0.08 });
  let raised = 0;
  const state = { waving: false, look: { x: 0, y: 0 } };

  const setMood = (name) => {
    state.mood = name;
    const m = MOODS[name];
    showMouth(m.mouth);
    for (const eye of eyes) eye.set(m.eyes);
  };
  setMood(rest);

  return {
    state,
    setMood,
    /** Back to this person's everyday face. */
    relax: () => setMood(rest),
    /** Chew happily for a moment, then smile. */
    chew(seconds = 0.9) {
      chewing = seconds;
      setMood('chew');
    },
    lookAtPoint(x, y) {
      state.look.x = Math.max(-0.5, Math.min(0.5, x));
      state.look.y = Math.max(-0.35, Math.min(0.35, y));
    },
    mouthPosition() {
      return mouth.getWorldPosition(new THREE.Vector3());
    },
    animate(dt) {
      time += dt;
      nextBlink -= dt;
      const blink = nextBlink < 0.13;
      if (nextBlink < 0) nextBlink = 2 + Math.random() * 3;
      if (MOODS[state.mood].eyes === 'open') for (const eye of eyes) eye.set(blink ? 'shut' : 'open');
      // Eyes arrive first, the head follows.
      for (const eye of eyes) eye.look(state.look.x, state.look.y, Math.min(1, dt * 14));

      head.rotation.y += (state.look.x - head.rotation.y) * Math.min(1, dt * 7);
      head.rotation.x += (-state.look.y - head.rotation.x) * Math.min(1, dt * 7);
      head.rotation.z = Math.sin(time * 1.3) * 0.035;
      body.scale.y = 1 + Math.sin(time * 2.2) * 0.012;

      if (chewing > 0) {
        chewing -= dt;
        // Munching: the mouth goes small, smaller, small.
        showMouth(Math.sin(time * 16) > 0 ? 'flat' : 'kiss');
        head.position.y = headAt + Math.abs(Math.sin(time * 8)) * 0.035;
        if (chewing <= 0) {
          head.position.y = headAt;
          setMood(rest);
        }
      }
      // A waving arm reaches out from under the big head.
      raised += ((state.waving ? 1 : 0) - raised) * Math.min(1, dt * 9);
      if (raised > 0.01) arms[1].position.lerpVectors(armAt, WAVE_FROM, raised);
      if (state.waving)
        arms[1].rotation.z = armRest[1] + (1.85 + Math.sin(time * 9) * 0.3 - armRest[1]) * raised;
      else if (!state.freeArms) {
        arms.forEach((a, i) => {
          const resting = armRest[i] + Math.sin(time * 2.2 + i) * 0.03;
          a.rotation.z += (resting - a.rotation.z) * Math.min(1, dt * 8);
        });
      }
    },
  };
}
