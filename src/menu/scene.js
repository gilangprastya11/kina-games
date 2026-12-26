// Kina, Mamah and Ayah waiting on the hill above the toys.
import { member } from '../characters/family.js';

const FLOOR = 0.12;
export const FAMILY_FILES = ['kina', 'mamah', 'ayah', 'props/hat_ember'];

/** The empty hill, ready at once. */
export function hill(play) {
  const short = play.stage.height < 480;
  // Portrait: everybody stands in the top third, so the toys show sooner.
  const tall = (9.4 * play.stage.height) / play.stage.width;
  const y = play.portrait ? 0.3 - 0.15 * tall : short ? 0.4 : -0.3;
  play.frame({ w: 9.4, h: short ? 8.6 : 9.6, y, tilt: 0.05 });
  play.ground('', FLOOR);
}

/** The family pops up as soon as it is loaded. */
export function family(play) {
  const people = [
    ['mamah', -2.6, 0.95],
    ['kina', 0, 1.12],
    ['ayah', 2.65, 0.95],
  ].map(([id, x, s], i) => {
    const p = member(id, { hat: id === 'kina' });
    p.scale.multiplyScalar(s);
    play.add(p, x, FLOOR, id === 'kina' ? 0.8 : 0);
    play.popIn(p, 0.15 + i * 0.12, p.scale.x);
    play.on(p, {
      slop: 0,
      tap: () => {
        play.sfx.giggle();
        play.say(p.spec.name);
        p.setMood('happy');
        play.fx.burst(
          { x, y: 3.4, z: 1.5 },
          { shape: 'heart', count: 8, speed: 2.4, size: 0.26, gravity: 1 },
        );
        play.tw.to(p.position, { y: p.position.y + 0.01 }, 0.01).then(async () => {
          await play.tw.to(p.position, { y: FLOOR + 0.7 }, 0.22, 'out');
          await play.tw.to(p.position, { y: FLOOR }, 0.45, 'outBounce');
          p.relax();
        });
      },
    });
    return p;
  });
  people[1].state.waving = true;

  play.tick((dt, t) => {
    people.forEach((p, i) => p.lookAtPoint(Math.sin(t * 0.6 + i * 2) * 0.25, 0));
  });
}
