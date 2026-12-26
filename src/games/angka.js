// Trace a number with a little chick, then count up to it with that many things.
// Counting ends on the number itself, so every number is said only once.
import * as THREE from 'three';
import { GLYPHS, advance } from '../kit/strokes.js';
import { glyphGeometry, makeLetter } from '../kit/letters.js';
import { glossy, toy } from '../kit/materials.js';
import { group, mesh, puffy, starShape } from '../kit/shapes.js';
import { makeAnimal } from '../kit/animals.js';
import { makeFood } from '../kit/food.js';
import { NUMBERS } from '../parent/phrases.js';

const SIZE = 5.2;
const THICK = 0.115;
const COLOURS = ['#f2547d', '#ffb52e', '#3fa9f5', '#5cc46a', '#9b6ff0', '#ff7f45'];
const THINGS = ['apel', 'stroberi', 'donat', 'pisang', 'esKrim'];

export default {
  id: 'angka',
  title: 'Tulis angka',
  say: 'Ikuti jalannya!',
  place: 'clouds',
  sky: ['#8a7bf0', '#d5cdff'],
  mat: '#b0a4fa',
  tune: 'twinkle',
  icon() {
    const g = group();
    ['1', '2', '3'].forEach((c, i) => {
      const n = makeLetter(c, COLOURS[i], { size: 1.35, thick: 0.15 });
      n.position.set((i - 1) * 1.05, i === 1 ? 0.15 : -0.1, i === 1 ? 0.2 : 0);
      n.rotation.z = (1 - i) * 0.12;
      g.add(n);
    });
    return g;
  },

  start(play) {
    play.frame({ w: 6.4, h: 9.4, y: 0.2 });
    const chick = play.add(makeAnimal('anakAyam'), 0, 0, 1.2);
    chick.scale.setScalar(1.05);
    const marker = play.add(puffy(starShape(0.32), 0.1, glossy('#ffd23f'), 0, 0, 0.9, 0.07));
    const beadShape = new THREE.SphereGeometry(THICK * SIZE * 1.03, 16, 12);
    let n = 0;
    let base;
    let beads;
    let filled = 0;
    let strokes = [];
    let current = 0;
    let index = 0;
    let done = true;

    const next = () => {
      n = (n % 9) + 1;
      const char = String(n);
      const { w } = GLYPHS[char];
      strokes = GLYPHS[char].strokes.map((s) =>
        s.map(([x, y]) => [(x - w / 2) * SIZE, (y - 0.5) * SIZE + 0.4]),
      );
      base = play.add(mesh(glyphGeometry(char, SIZE, THICK), toy('#ffffff', { rough: 0.8 })), 0, 0.4, -0.25);
      play.popIn(base, 0, 1);
      const total = strokes.reduce((a, s) => a + s.length, 0);
      beads = new THREE.InstancedMesh(
        beadShape.clone(),
        glossy(COLOURS[n % COLOURS.length], { rough: 0.3 }),
        total * 2 + 40,
      );
      beads.count = 0;
      beads.frustumCulled = false;
      play.add(beads);
      filled = current = index = 0;
      done = false;
      place();
    };

    const m = new THREE.Matrix4();
    const place = () => {
      const s = strokes[current];
      const [x, y] = s[index];
      play.tw.to(chick.position, { x, y: y - 0.35 }, 0.1);
      const [ex, ey] = s.at(-1);
      marker.position.set(ex, ey, 0.9);
      marker.visible = index < s.length - 4;
    };

    const follow = (p) => {
      if (done) return;
      const at = p.at(0.5);
      const s = strokes[current];
      const now = advance(s, index, [at.x, at.y], 1.15, 6);
      if (now === index && beads.count > 0) return;
      for (let i = index; i <= now; i++) {
        // One more bead half way back keeps the line smooth.
        const [px, py] = s[Math.max(0, i - 1)];
        beads.setMatrixAt(filled++, m.makeTranslation((s[i][0] + px) / 2, (s[i][1] + py) / 2, 0));
        beads.setMatrixAt(filled++, m.makeTranslation(s[i][0], s[i][1], 0));
      }
      index = Math.min(now + 1, s.length - 1);
      beads.count = Math.min(filled, beads.instanceMatrix.count);
      beads.instanceMatrix.needsUpdate = true;
      if (filled % 8 < 4) play.sfx.tick();
      if (now >= s.length - 2) {
        play.sfx.good();
        play.fx.burst({ x: s.at(-1)[0], y: s.at(-1)[1], z: 1.4 }, { count: 9, speed: 3, size: 0.24 });
        if (current < strokes.length - 1) {
          current++;
          index = 0;
        } else return count();
      }
      place();
    };

    const count = async () => {
      done = true;
      marker.visible = false;
      await play.tw.to(chick.position, { x: 2.2, y: 2.9 }, 0.5, 'outBack');
      const kind = THINGS[n % THINGS.length];
      const perRow = n > 5 ? Math.ceil(n / 2) : n;
      const things = [];
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / perRow);
        const inRow = row ? n - perRow : perRow;
        const t = makeFood(kind, 0.85);
        play.add(t, ((i % perRow) - (inRow - 1) / 2) * 1.1, -3.1 - row * 1.05 + (n > 5 ? 0.3 : 0), 1);
        play.popIn(t, 0, 0.85);
        things.push(t);
        play.sfx.pop(0.8 + i * 0.07);
        // The next one waits until this number has been said to the end.
        await Promise.all([play.say(NUMBERS[i]), play.tw.wait(0.6)]);
      }
      play.squash(base, 0.1);
      await play.win();
      [base, beads, ...things].forEach((o) => play.remove(o));
      await play.tw.wait(0.35);
      next();
    };

    play.any({ down: follow, move: follow });
    play.tick((dt, t) => (marker.rotation.z = Math.sin(t * 3) * 0.3));
    next();
    play.hint = () => {
      if (done) return null;
      const s = strokes[current];
      const [x, y] = s[index];
      const [tx, ty] = s[Math.min(s.length - 1, index + 6)];
      return { type: 'drag', at: { x, y, z: 0.5 }, to: { x: tx, y: ty, z: 0.5 } };
    };
  },
};
