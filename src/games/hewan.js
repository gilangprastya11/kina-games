// Who is behind the bush? First meet everybody, then find the one we ask for.
import { makeAnimal, ANIMALS } from '../kit/animals.js';
import { animalSound } from '../core/sfx.js';
import { bush } from '../kit/nature.js';

const NAMES = {
  sapi: 'Sapi',
  kucing: 'Kucing',
  ayam: 'Ayam',
  bebek: 'Bebek',
  domba: 'Domba',
  gajah: 'Gajah',
};
const SIZE = { sapi: 0.82, kucing: 0.92, ayam: 0.88, bebek: 1.02, domba: 0.92, gajah: 0.74 };

export default {
  id: 'hewan',
  title: 'Suara hewan',
  say: 'Siapa di balik semak?',
  place: 'farm',
  sky: ['#86d2ff', '#f1fbe8'],
  mat: '#b6e89f',
  tune: null,
  icon: () => makeAnimal('sapi'),

  start(play) {
    const tall = play.portrait;
    const columns = tall ? 2 : 3;
    const stepX = tall ? 3.2 : 3.4;
    play.frame({ w: tall ? 6.8 : 10.6, h: tall ? 11.8 : 9, y: tall ? 0.6 : -0.1, tilt: 0.1 });
    play.world.horizon = tall ? 0.8 : 0.72;
    const rows = 6 / columns;
    const spots = Array.from({ length: 6 }, (_, i) => {
      const row = Math.floor(i / columns);
      return {
        x: ((i % columns) - (columns - 1) / 2) * stepX,
        y: ((rows - 1) / 2) * 3.4 - row * 3.4 - 0.7,
        z: row * 1.2,
      };
    });
    for (let r = 0; r < rows; r++) {
      const s = spots[r * columns];
      play.shade(s.y - 0.7, s.z);
    }

    let friends = [];
    let wanted = null;
    let meeting = true;
    let locked = false;

    const setUp = () => {
      const kinds = [...ANIMALS].sort(() => Math.random() - 0.5);
      friends = spots.map((s, i) => {
        const a = makeAnimal(kinds[i]);
        a.scale.setScalar(SIZE[kinds[i]]);
        play.add(a, s.x, s.y - 0.7, s.z - 0.6);
        a.visible = false; // nothing may stick out from under the bush
        const b = play.add(bush(['#ffffff', '#f4ffd8', '#dff5e6'][i % 3], 1.12), s.x, s.y - 0.35, s.z + 0.5);
        play.popIn(b, i * 0.05, 1.12);
        const f = { a, b, s, kind: kinds[i], met: false, busy: false };
        play.on(b, { slop: 16, tap: () => touch(f) });
        return f;
      });
    };

    const show = async (f) => {
      f.busy = true;
      f.a.visible = true;
      play.sfx.pop();
      play.squash(f.b, 0.12);
      play.tw.to(f.a.position, { y: f.s.y + 0.35 }, 0.4, 'outBack');
      await play.tw.wait(0.25);
      animalSound[f.kind]();
      play.tw.to(f.a.rotation, { y: 0.35 }, 0.6, 'yoyo');
      await play.tw.wait(1.2);
      await Promise.all([play.say(NAMES[f.kind]), play.tw.wait(0.8)]);
    };

    const hide = async (f) => {
      await play.tw.to(f.a.position, { y: f.s.y - 0.45 }, 0.35);
      f.busy = false;
    };

    const touch = async (f) => {
      if (f.busy || locked) return;
      if (!meeting && wanted === f) {
        locked = true;
        wanted = null;
        await show(f);
        play.fx.burst({ x: f.s.x, y: f.s.y + 2, z: 2 }, { shape: 'heart', count: 12, speed: 3, size: 0.3 });
        await play.win(`Ya, itu ${NAMES[f.kind]}!`);
        await hide(f);
        locked = false;
        ask();
        return;
      }
      await show(f);
      f.met = true;
      if (meeting && friends.every((x) => x.met) && !locked) {
        locked = true;
        await play.win('Halo, semua hewan!');
        // From now on everybody peeks out, so finding is about knowing.
        meeting = false;
        await Promise.all(friends.map(hide));
        locked = false;
        ask();
      } else if (!meeting) await hide(f);
      else f.busy = false;
    };

    const ask = async () => {
      const others = friends.filter((f) => f !== wanted);
      wanted = others[Math.floor(Math.random() * others.length)];
      // First the question, then the animal calls: together nobody hears either.
      const { kind } = wanted;
      await play.say(`Mana ${NAMES[kind]}?`);
      if (wanted?.kind === kind) animalSound[kind]();
    };

    let reminder = 0;
    play.tick((dt) => {
      reminder += dt;
      if (wanted && play.input.idle > 6 && reminder > 6) {
        reminder = 0;
        play.say(`Mana ${NAMES[wanted.kind]}?`);
        play.squash(wanted.a, 0.12);
      }
    });
    setUp();
    play.hint = () => {
      const f = meeting ? friends.find((x) => !x.met && !x.busy) : wanted;
      return f && !locked && { type: 'tap', at: { x: f.s.x, y: f.s.y + 0.2, z: f.s.z + 1 } };
    };
  },
};
