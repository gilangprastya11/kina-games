// It is evening in the garden. Shine around with the flashlight: who is there?
import * as THREE from 'three';
import { FAMILY, member } from '../characters/family.js';
import { animalSound } from '../core/sfx.js';
import { makeAnimal } from '../kit/animals.js';
import { Darkness } from '../kit/darkness.js';
import { glow } from '../kit/materials.js';
import { part } from '../kit/models.js';
import { bush, tree } from '../kit/nature.js';
import { ball, group, puffy, starShape } from '../kit/shapes.js';

// Who hides together. The animals of the first round load fastest.
const ROUNDS = [
  ['kucing', 'mamah', 'bebek', 'domba', 'kina'],
  ['ayah', 'ayam', 'raline', 'sapi', 'bubu'],
];
const SPOTS = [
  [-2.55, 0.5],
  [-1.15, -3.6],
  [0.35, 0.1],
  [1.75, -3.2],
  [2.65, 0.7],
];
const FLOOR = -2.5;
const DARK = 0.88;
const SPOT = 1.35; // size of the flashlight's circle
const LOOK = 0.3; // seconds of light until somebody is found

const nameOf = (id) => (FAMILY[id]?.name ?? id).toLowerCase().replace(/^./, (c) => c.toUpperCase());

/** Two little eyes that blink in the dark. */
function glowingEyes() {
  const white = new THREE.MeshBasicMaterial({ color: '#fff6cf', transparent: true, toneMapped: false });
  const eyes = group(...[-1, 1].map((s) => ball(0.075, white, s * 0.15, 0, 0)));
  for (const e of eyes.children) {
    e.castShadow = e.receiveShadow = false;
    e.renderOrder = 45;
    e.material.depthTest = false;
  }
  return eyes;
}

export default {
  id: 'senter',
  title: 'Main senter',
  say: 'Gelap! Cari temannya, yuk!',
  place: 'meadow',
  sky: ['#33407a', '#7d86c4'],
  mat: '#6f7bc8',
  tune: 'lullaby',
  icon() {
    const torch = group(part('props', 'torch'));
    torch.rotation.z = -0.7;
    torch.position.set(-0.25, -0.3, 0);
    const star = (r, x, y) => {
      const s = puffy(starShape(r), 0.06, glow('#ffe27a', 0.7), x, y, 0, 0.05);
      s.rotation.z = 0.2;
      return s;
    };
    return group(torch, star(0.36, 0.95, 0.75), star(0.2, 0.45, 1.1), star(0.18, 1.2, 0.2));
  },

  start(play) {
    play.frame({ w: 7.4, h: 9, y: 0.3, tilt: 0.16 });
    play.ground('', FLOOR);
    for (const [x, z, s] of [
      [-3.6, -4.2, 1.5],
      [3.7, -4.4, 1.6],
    ])
      play.add(tree(s), x, FLOOR, z);
    for (const [x, z, s] of [
      [-3.4, 0.1, 0.8],
      [-0.4, -3.2, 0.85],
      [2.6, -2.8, 0.8],
      [1.2, -0.1, 0.75],
      [-1.55, -3.1, 0.6],
    ])
      play.add(bush('#ffffff', s), x, FLOOR + 0.2, z);

    const darkness = new Darkness(play.stage);
    play.add(darkness.sheet);
    const torch = play.add(group(part('props', 'torch')), 0, 0, 2.2);
    torch.children[0].material = torch.children[0].material.clone();
    torch.children[0].material.transparent = true; // drawn after the darkness, so it stays bright
    torch.children[0].renderOrder = 46;
    torch.scale.setScalar(0.85);

    const beam = { at: new THREE.Vector3(0, 1.2, 0), r: SPOT };
    const wanted = beam.at.clone();
    const night = { dark: 0 };
    let round = 0;
    let friends = [];
    let busy = true;

    const evening = (dark, seconds) =>
      play.tw.to(night, { dark }, seconds, 'inOut', {
        onUpdate: () => {
          darkness.dark = night.dark;
          play.stage.setLight(1 - night.dark * 0.35);
        },
      });

    const hide = () => {
      friends = ROUNDS[round++ % ROUNDS.length].map((id, i) => {
        const person = Boolean(FAMILY[id]);
        const who = person ? member(id) : makeAnimal(id);
        who.scale.multiplyScalar(person ? 0.72 : 0.78);
        const [x, z] = SPOTS[i];
        play.add(who, x, FLOOR, z);
        const face = who.head.getWorldPosition(new THREE.Vector3());
        const eyes = play.add(glowingEyes());
        return { id, who, face, eyes, person, lit: 0, found: false };
      });
      darkness.lights = [beam];
    };

    const found = async (f) => {
      f.found = true;
      play.remove(f.eyes, 0.1);
      play.sfx.twinkle();
      const own = { at: f.face, r: 0.1 };
      darkness.lights.push(own);
      play.tw.to(own, { r: 1.15 }, 0.5, 'outBack');
      play.fx.burst({ x: f.face.x, y: f.face.y + 0.8, z: f.face.z + 1.5 }, { count: 9, speed: 3, size: 0.2 });
      f.who.setMood?.('happy');
      if (f.person) f.who.state.waving = true;
      hop(f);
      const all = friends.every((x) => x.found);
      if (all) busy = true;
      play.say('Ketemu!', { after: true });
      await play.say(nameOf(f.id), { after: true });
      if (!f.person) animalSound[f.id]();
      if (all) finish();
    };

    const hop = async ({ who }) => {
      await play.tw.to(who.position, { y: FLOOR + 0.6 }, 0.2);
      await play.tw.to(who.position, { y: FLOOR }, 0.4, 'outBounce');
    };

    const finish = async () => {
      await play.tw.wait(0.8);
      evening(0, 1.2);
      friends.forEach((f, i) => play.tw.wait(i * 0.12).then(() => hop(f)));
      await play.win('Ketemu semua!');
      await Promise.all(friends.map((f) => play.remove(f.who)));
      await play.visitors;
      hide();
      await evening(DARK, 1.2);
      busy = false;
    };

    const aim = (p) => wanted.copy(p.at(0));
    play.any({ down: aim, move: aim });

    const way = new THREE.Vector3();
    play.tick((dt, t) => {
      beam.at.lerp(wanted, Math.min(1, dt * 14));
      const e = play.stage.edges(torch.position.z);
      torch.position.set((e.left + e.right) / 2, e.bottom + 0.55, torch.position.z);
      way.copy(beam.at).sub(torch.position).setZ(0).normalize();
      torch.rotation.z = Math.atan2(-way.x, way.y);
      darkness.from.copy(torch.position).addScaledVector(way, 0.8);
      darkness.update();
      const spot = play.stage.toScreen(beam.at);
      const near = SPOT * 0.8 * play.stage.pixelsPerUnit(beam.at);
      for (const f of friends) {
        if (f.found) continue;
        f.eyes.scale.y = (t * 0.7 + f.face.x) % 2 < 0.12 ? 0.1 : 1; // blink
        const face = play.stage.toScreen(f.face);
        const lit = !busy && Math.hypot(face.x - spot.x, face.y - spot.y) < near;
        f.eyes.visible = !lit;
        // Between the face and the camera, so they always cover the real eyes.
        way.copy(play.stage.camera.position).sub(f.face).normalize();
        f.eyes.position.copy(f.face).add(way);
        f.lit = lit ? f.lit + dt : 0;
        if (f.lit > LOOK) found(f);
      }
    });
    hide();
    evening(DARK, 1.4).then(() => (busy = false));
    play.hint = () => {
      const f = !busy && friends.find((x) => !x.found);
      return f && { type: 'drag', at: beam.at, to: f.face };
    };
  },
};
