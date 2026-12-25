// Peekaboo: somebody from the family hides, a tap brings them out.
import { member, FAMILY, FAMILY_IDS } from '../characters/family.js';
import { box, group, puffy, starShape } from '../kit/shapes.js';
import { bush, flower } from '../kit/nature.js';
import { PHOTOS, photoFrame } from '../kit/photos.js';

const giftBox = () => {
  const lid = group(
    box(3.5, 0.55, 3, '#ff7fa6', 0, 0, 0, 0.15),
    box(0.6, 0.58, 3.04, '#ffd23f', 0, 0, 0, 0.1),
  );
  for (const s of [-1, 1]) {
    const loop = puffy(starShape(0.4, 0.75, 4), 0.12, '#ffd23f', s * 0.38, 0.5, 0.6);
    lid.add(loop);
  }
  lid.position.y = 3.1;
  const g = group(
    box(3.2, 3, 2.7, '#f2547d', 0, 1.45, 0, 0.18),
    box(0.6, 3.02, 2.74, '#ffd23f', 0, 1.45, 0, 0.1),
    lid,
  );
  return Object.assign(g, { lid });
};

const curtain = () => {
  const halves = [-1, 1].map((side) => {
    const half = group();
    for (let i = 0; i < 5; i++)
      half.add(
        box(0.5, 4.6, 0.4, i % 2 ? '#7fb0e3' : '#96c2ef', side * (0.22 + i * 0.44), 2.3, (i % 2) * 0.12, 0.2),
      );
    return half;
  });
  const g = group(...halves, box(6, 0.3, 0.5, '#f4b13e', 0, 4.7, 0, 0.14));
  return Object.assign(g, { halves });
};

export default {
  id: 'ciluk-ba',
  title: 'Ciluk ba!',
  say: 'Ciluk... ba!',
  place: 'meadow',
  sky: ['#ffc6d9', '#fff0e2'],
  mat: '#ffa9c4',
  icon() {
    const kina = member('kina');
    kina.setMood('happy');
    const b = bush('#ffffff', 1.5);
    b.position.set(0, 0.2, 1.3);
    return group(kina, b);
  },

  start(play) {
    play.frame({ w: 6.4, h: 8, y: 2.2 });
    play.ground('#a7dd8d');
    for (const x of [-2.7, 2.7]) play.add(flower(x < 0 ? '#ffffff' : '#ffb52e'), x, 0, 1.4);

    const covers = ['bush', 'gift', 'curtain'];
    let round = 0;
    let cover;

    const next = () => {
      const kind = covers[round % covers.length];
      const usePhoto = PHOTOS.length > 0 && round % 3 === 2;
      const photo = PHOTOS[Math.floor(Math.random() * PHOTOS.length)];
      const id = usePhoto
        ? photo.who
        : round === 0
          ? 'kina'
          : FAMILY_IDS[(round * 5 + Math.floor(Math.random() * 2)) % FAMILY_IDS.length];
      const who = usePhoto ? group(photoFrame(photo, 3.1)) : member(id);
      if (usePhoto) who.children[0].position.y = 2.1;
      const hidden = { bush: -2.7, gift: -1.5, curtain: 0 }[kind];
      play.add(who, 0, hidden, 0);
      who.visible = kind !== 'gift';

      cover = { bush: () => bush('#ffffff', 2.1), gift: giftBox, curtain }[kind]();
      play.add(cover, 0, 0, kind === 'curtain' ? 1.7 : kind === 'gift' ? 0 : 1.6);
      play.popIn(cover, 0, cover.scale.x);
      // A little peek gives the game away.
      const mine = cover;
      if (kind === 'bush')
        play.tw.wait(0.9).then(() => cover === mine && play.tw.to(who.position, { y: 0 }, 0.5));

      play.on(cover, { tap: () => reveal(kind, who, FAMILY[id]?.name ?? id) });
      round++;
    };

    /** All the way out, so we see the whole person from head to shoes. */
    const comeOut = async (kind, who) => {
      if (kind === 'curtain') return play.tw.to(who.position, { y: 0, z: 2.3 }, 0.6, 'outBack');
      // A big jump over the bush or out of the box, landing in front of it.
      await play.tw.to(who.position, { y: 2.9 }, 0.38, 'out');
      play.tw.to(who.position, { z: 3.3 }, 0.36, 'linear');
      await play.tw.to(who.position, { y: 0 }, 0.36, 'in');
      play.squash(who, 0.12);
    };

    const reveal = async (kind, who, name) => {
      play.input.off(cover);
      const old = cover;
      cover = null;
      who.visible = true;
      play.sfx.boing();
      play.say('Ciluk... ba!');
      if (kind === 'curtain') old.halves.forEach((h, i) => play.tw.to(h.scale, { x: 0.32 }, 0.5));
      if (kind === 'curtain')
        old.halves.forEach((h, i) => play.tw.to(h.position, { x: (i ? 1 : -1) * 1.9 }, 0.5));
      if (kind === 'gift') {
        play.tw.to(old.lid.position, { x: 2.4, y: 6.5 }, 0.6);
        play.tw.to(old.lid.rotation, { z: -2 }, 0.6);
        play.tw.scale(old.lid, 0.001, 0.4, 'in', { delay: 0.45 });
      }
      who.setMood?.('happy');
      play.fx.burst({ x: 0, y: 3.4, z: 2 }, { shape: 'heart', count: 14, speed: 4, size: 0.3, gravity: 2 });
      await comeOut(kind, who);
      if (who.state) who.state.waving = true;
      play.sfx.giggle();
      play.on(who, { tap: () => (play.sfx.giggle(), play.squash(who)) });
      await play.tw.wait(0.7);
      play.say(name);
      await play.tw.wait(1.5);
      if (round % 3 === 0) await play.win();
      play.remove(old);
      await play.remove(who, 0.25);
      next();
    };

    next();
    play.hint = () => cover && { type: 'tap', at: { x: 0, y: 1.6, z: 2 } };
  },
};
