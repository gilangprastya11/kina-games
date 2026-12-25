// Very long arms for a very big hug. Hold anywhere to stretch.
import * as THREE from 'three';
import { member } from '../characters/family.js';
import { group, puffy, heartShape } from '../kit/shapes.js';
import { glossy } from '../kit/materials.js';

const PAIRS = [
  ['ayah', 'kina'],
  ['kina', 'mamah'],
  ['akung', 'raline'],
  ['uti', 'kina'],
  ['mamah', 'ayah'],
  ['nenek', 'kina'],
  ['bubu', 'kina'],
];

const TURN = 0.95; // how far the giver looks sideways

export default {
  id: 'peluk',
  title: 'Peluk jauh',
  say: 'Tahan, lalu peluk!',
  place: 'meadow',
  sky: ['#8ed2f5', '#fff1d6'],
  mat: '#ff9db7',
  tune: 'lullaby',
  icon: () => group(puffy(heartShape(2), 0.4, glossy('#f2547d'), 0, 0, 0, 0.22)),

  start(play) {
    play.frame({ w: 9.6, h: 8, y: 1.7 });
    play.ground('#ffe2a3');

    const LEFT = -3.1;
    const RIGHT = 3.1;
    let round = 0;
    let giver;
    let friend;
    let reach = 0;
    let holding = 0;
    let hugging = false;
    let beep = 0;
    const forward = new THREE.Vector3();

    const next = () => {
      const [a, b] = PAIRS[round++ % PAIRS.length];
      giver = play.add(member(a), LEFT, 0, 0);
      friend = play.add(member(b), RIGHT, 0, 0);
      giver.rotation.y = TURN;
      friend.rotation.y = -0.65;
      play.popIn(giver);
      play.popIn(friend, 0.15);
      friend.state.waving = true;
      giver.state.freeArms = true;
      reach = 0.55;
      hugging = false;
    };

    const length = () => RIGHT - LEFT - 0.75;

    const hug = async () => {
      hugging = true;
      friend.state.waving = false;
      play.sfx.boing();
      const state = { k: length() };
      giver.setMood('happy');
      friend.setMood('happy');
      play.tw.to(giver.position, { x: -0.85 }, 0.7, 'outBack');
      play.tw.to(friend.position, { x: 0.85 }, 0.7, 'outBack');
      await play.tw.to(state, { k: 1.35 }, 0.7, 'outBack', { onUpdate: () => (reach = state.k) });
      play.sfx.kiss();
      for (let i = 0; i < 3; i++) {
        play.fx.burst(
          { x: (i - 1) * 1.2, y: 3.6, z: 1.4 },
          { shape: 'heart', count: 9, speed: 3, size: 0.36, gravity: -0.8, life: 1.6 },
        );
      }
      play.tw.to(giver.rotation, { z: -0.1 }, 0.5, 'yoyo');
      play.tw.to(friend.rotation, { z: 0.1 }, 0.5, 'yoyo');
      await play.win(`${giver.spec.name} sayang ${friend.spec.name}!`);
      play.remove(giver);
      await play.remove(friend);
      next();
    };

    play.any({
      down: () => holding++,
      up: () => (holding = Math.max(0, holding - 1)),
    });
    play.tick((dt, t) => {
      if (!giver) return;
      if (!hugging) {
        const before = reach;
        reach += holding ? dt * 2.3 : -dt * 0.7;
        reach = Math.max(0.55, Math.min(length(), reach));
        giver.setMood(holding ? 'open' : 'smile');
        beep -= dt;
        if (holding && reach > before && beep < 0) {
          beep = 0.16;
          play.sfx.pop(0.6 + (reach / length()) * 0.9);
        }
        friend.lookAtPoint(-0.3, 0);
        if (reach >= length()) hug();
      }
      // Both arms point at the friend, whichever way the giver is turned.
      const size = giver.spec.size ?? 1;
      const wiggle = hugging ? 0 : Math.sin(t * 9) * 0.03;
      giver.arms.forEach((arm, i) => {
        forward.set(Math.cos(TURN), wiggle * (i ? 1 : -1), Math.sin(TURN)).normalize();
        arm.pointTo(forward);
        arm.stretch(reach / size);
      });
      giver.head.rotation.y = -0.4; // so we still see the face
    });

    next();
    play.hint = () => !hugging && { type: 'hold', at: { x: LEFT, y: 1.6, z: 1 } };
  },
};
