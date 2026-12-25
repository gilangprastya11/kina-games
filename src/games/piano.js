// Rainbow xylophone. The glowing bar shows the next note of a song, but
// every bar is right.
import { TUNES } from '../core/music.js';
import { bell } from '../core/sfx.js';
import { ball, box, group, pill } from '../kit/shapes.js';
import { glossy } from '../kit/materials.js';
import { makeAnimal } from '../kit/animals.js';

const KEYS = [60, 62, 64, 65, 67, 69, 71, 72];
const COLOURS = ['#ef4655', '#ff8a3c', '#ffc93c', '#5cc46a', '#1fc1b4', '#3fa9f5', '#7a6ff0', '#e86fc4'];
const SONGS = ['twinkle', 'lamb', 'joy'];

const bar = (i, w = 0.78) => {
  const h = 4.3 - i * 0.25;
  const m = glossy(COLOURS[i], { own: true, rough: 0.2, emissive: COLOURS[i], emissiveIntensity: 0 });
  return Object.assign(
    group(
      box(w, h, 0.34, m, 0, 0, 0, 0.16),
      ball(0.09, '#fff4d8', 0, h / 2 - 0.35, 0.16),
      ball(0.09, '#fff4d8', 0, -h / 2 + 0.35, 0.16),
    ),
    { glowing: m },
  );
};

export default {
  id: 'piano',
  title: 'Piano pelangi',
  say: 'Ayo main musik!',
  place: 'nursery',
  sky: ['#ffb3cf', '#fff0dc'],
  mat: '#ffbdd3',
  tune: null,
  icon() {
    const g = group();
    for (let i = 0; i < 5; i++) {
      const b = bar(Math.floor(i * 1.5));
      b.position.x = (i - 2) * 0.88;
      b.scale.y = 0.8 - i * 0.05;
      g.add(b);
    }
    g.rotation.z = 0.12;
    return g;
  },

  start(play) {
    play.frame({ w: 7.6, h: 8.6, y: 0.5, tilt: 0.25 });
    play.ground('#ffd9a6', -2.4);
    const rails = [1.35, -1.35].map((y) => {
      const r = pill(0.16, 7, '#c98a5a', 0, -0.75 + y, -0.35);
      r.rotation.z = Math.PI / 2;
      return play.add(r);
    });
    rails[0].rotation.z += 0.06;
    rails[1].rotation.z -= 0.06;
    const keys = KEYS.map((midi, i) => {
      const k = play.add(bar(i), (i - 3.5) * 0.9, -0.75, 0);
      k.userData.midi = midi;
      play.popIn(k, i * 0.05, 1);
      return k;
    });
    const dancers = ['kucing', 'bebek', 'domba'].map((kind, i) => {
      const a = makeAnimal(kind);
      a.scale.setScalar(0.8);
      play.add(a, (i - 1) * 2.3, 2.15, -1.6);
      return a;
    });
    play.add(box(8, 0.4, 2, '#f7a8c4', 0, 1.95, -1.6, 0.18));

    let song = 0;
    let at = 0;
    let locked = false;
    const lastKey = new Map(); // each finger remembers its bar, for sliding

    const target = () => {
      const n = TUNES[SONGS[song]];
      return keys.find((k) => k.userData.midi === n[at % n.length].midi) ?? keys[0];
    };

    const strike = async (k) => {
      bell(k.userData.midi + 12, { volume: 0.42, length: 1.3 });
      play.squash(k, 0.05);
      play.tw.to(k.position, { z: -0.22 }, 0.22, 'yoyo');
      play.fx.burst(
        { x: k.position.x, y: 1.3, z: 0.6 },
        {
          shape: 'note',
          count: 1,
          speed: 1,
          up: 2.6,
          size: 0.55,
          gravity: -0.5,
          life: 1.3,
          flat: true,
          colours: [COLOURS[keys.indexOf(k)]],
        },
      );
      const d = dancers[keys.indexOf(k) % 3];
      play.tw.to(d.position, { y: 2.65 }, 0.3, 'yoyo').then(() => (d.position.y = 2.15));
      if (locked || k !== target()) return;
      at++;
      const length = Math.min(TUNES[SONGS[song]].length, 26);
      if (at < length) return;
      locked = true;
      await play.tw.wait(0.6);
      await play.win('Lagunya bagus!');
      at = 0;
      song = (song + 1) % SONGS.length;
      locked = false;
    };

    const under = (p) => {
      const w = p.at(0.2);
      return keys.find((k) => Math.abs(k.position.x - w.x) < 0.45 && w.y < 1.8 && w.y > -3.4);
    };
    const touch = (p) => {
      const k = under(p);
      if (k && lastKey.get(p.id) !== k) strike(k);
      lastKey.set(p.id, k);
    };
    play.any({ down: touch, move: touch, up: (p) => lastKey.delete(p.id) });
    play.tick((dt, t) => {
      const next = !locked && target();
      for (const k of keys) {
        const goal = k === next ? 0.45 + Math.sin(t * 6) * 0.25 : 0;
        k.glowing.emissiveIntensity += (goal - k.glowing.emissiveIntensity) * Math.min(1, dt * 12);
      }
    });
    play.hint = () => !locked && { type: 'tap', at: { x: target().position.x, y: -0.8, z: 0.3 } };
  },
};
