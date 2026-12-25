// Spelling the family's names: bring every letter home.
import { member, FAMILY, FAMILY_IDS } from '../characters/family.js';
import { LETTER_COLOURS, glyphWidth, makeLetter } from '../kit/letters.js';
import { group } from '../kit/shapes.js';
import { toy } from '../kit/materials.js';

/** The closest empty place for this letter, or null. Exported for tests. */
export function bestSlot(slots, char, x, y, reach) {
  let best = null;
  let bestDistance = reach;
  for (const s of slots) {
    if (s.filled || s.char !== char) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestDistance) {
      best = s;
      bestDistance = d;
    }
  }
  return best;
}

export default {
  id: 'huruf',
  title: 'Huruf keluarga',
  say: 'Ayo susun hurufnya!',
  place: 'nursery',
  sky: ['#bfe6ff', '#fdf6e6'],
  mat: '#a5dbff',
  tune: 'jacques',
  icon() {
    const k = makeLetter('K', LETTER_COLOURS[0], { size: 1.6, thick: 0.15, face: true });
    k.position.x = -0.75;
    k.rotation.z = 0.1;
    const a = makeLetter('A', LETTER_COLOURS[1], { size: 1.6, thick: 0.15, face: true });
    a.position.x = 0.85;
    a.rotation.z = -0.08;
    return group(k, a);
  },

  start(play) {
    play.frame({ w: 8, h: 9, y: 0 });
    const thick = 0.135;
    let round = 0;
    let slots = [];
    let letters = [];

    const next = () => {
      const id = FAMILY_IDS[round++ % FAMILY_IDS.length];
      const chars = [...FAMILY[id].name];
      const gap = 0.12;
      const natural = chars.reduce((w, c) => w + glyphWidth(c, 1, thick) + gap, -gap);
      const size = Math.min(1.9, 7.2 / natural);
      const outline = toy('#ffffff', { own: true, transparent: true, opacity: 0.62, rim: 0 });

      let x = (-natural * size) / 2;
      slots = chars.map((char) => {
        const w = glyphWidth(char, size, thick);
        const slot = { char, x: x + w / 2, y: 0, filled: false };
        x += w + gap * size;
        slot.shape = play.add(makeLetter(char, '#fff', { size, thick, material: outline }), slot.x, 0, -0.3);
        slot.shape.traverse((o) => (o.castShadow = false));
        return slot;
      });

      const colours = {};
      const order = chars.map((_, i) => i).sort(() => Math.random() - 0.5);
      letters = chars.map((char, i) => {
        const colour = (colours[char] ??=
          LETTER_COLOURS[(Object.keys(colours).length + round) % LETTER_COLOURS.length]);
        const l = makeLetter(char, colour, { size, thick, face: true });
        const place = order[i];
        const row = place % 2 ? 1 : -1;
        const inRow = Math.ceil(chars.length / 2);
        const lx = ((Math.floor(place / 2) + 0.5) / inRow - 0.5) * 6.2;
        play.add(l, lx, row * 2.7, 0.2);
        l.rotation.z = (Math.random() - 0.5) * 0.5;
        play.popIn(l, 0.1 * i);
        Object.assign(l.userData, { char, wobble: Math.random() * 6 });
        play.draggable(l, {
          z: 0.2,
          lift: 0.9,
          slop: 30,
          start: () => {
            play.say(char);
            play.sfx.pop(1.2);
            play.tw.to(l.rotation, { z: 0 }, 0.2);
          },
          move: () => drop(l, 0.55 * size),
          end: () => drop(l, 1.05 * size) || play.tw.to(l.position, { z: 0.2 }, 0.2),
        });
        return l;
      });
      round === 1 && play.tw.wait(1.8).then(() => play.say(FAMILY[id].name));
    };

    const drop = (l, reach) => {
      if (l.userData.home) return true;
      const slot = bestSlot(slots, l.userData.char, l.position.x, l.position.y, reach);
      if (!slot) return false;
      slot.filled = true;
      l.userData.home = slot;
      l.userData.held = false;
      play.input.off(l);
      play.sfx.good();
      play.tw.to(l.position, { x: slot.x, y: slot.y, z: 0 }, 0.25, 'outBack').then(() => {
        play.squash(l, 0.25);
        slot.shape.visible = false;
      });
      play.fx.burst({ x: slot.x, y: 0, z: 0.8 }, { count: 9, speed: 3, size: 0.2 });
      if (slots.every((s) => s.filled)) finish();
      return true;
    };

    const finish = async () => {
      const id = FAMILY_IDS[(round - 1) % FAMILY_IDS.length];
      await play.tw.wait(0.6);
      letters
        .slice()
        .sort((a, b) => a.position.x - b.position.x)
        .forEach((l, i) => {
          play.tw.to(l.position, { y: -2.9 }, 0.5, 'outBack', { delay: i * 0.06 });
        });
      const who = member(id);
      who.setMood('happy');
      who.state.waving = true;
      play.add(who, 0, -1.7, -0.4);
      play.popIn(who, 0.3, who.scale.x * 1.25);
      await play.tw.wait(0.7);
      await play.win(FAMILY[id].name);
      await play.tw.wait(0.8);
      slots.forEach((s) => play.remove(s.shape, 0));
      letters.forEach((l) => play.remove(l));
      await play.remove(who);
      next();
    };

    play.tick((dt, t) => {
      for (const l of letters)
        if (!l.userData.held && !l.userData.home)
          l.position.y += Math.sin(t * 2 + l.userData.wobble) * dt * 0.12;
    });

    next();
    play.hint = () => {
      const l = letters.find((o) => !o.userData.home);
      const s = l && slots.find((o) => !o.filled && o.char === l.userData.char);
      return s && { type: 'drag', at: l, to: { x: s.x, y: s.y, z: 0.5 } };
    };
  },
};
