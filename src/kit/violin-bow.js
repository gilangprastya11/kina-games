// The violin bow. It follows the finger in every direction, but keeps its angle
// across the violin and always stays on the strings.
import { group } from './shapes.js';
import { part } from './models.js';

const MIDDLE = { x: 0.02, y: 0.93 }; // on the strings, between the bridge and the black fingerboard
const NEAR = 1.8; // the finger moves on this plane, close to the strings
// How far the bow may go before it would leave the strings.
const ACROSS = { min: -1.4, max: 1.9 };
const ALONG = { min: -0.65, max: 2.05 };
const SHOW = 1.3; // how far the helping hand pulls to each side

const clamp = (value, { min, max }) => Math.max(min, Math.min(max, value));

/** The strings come down towards the pegs. */
const height = (along) => 1.87 - 0.07 * Math.max(0, along);

/** The bow, lying flat and tipped a little, so the white hair shows. */
function bowStick() {
  const tipped = group(part('props', 'bow').rotateZ(Math.PI / 2));
  tipped.rotation.x = 0.6;
  return group(tipped);
}

export function violinBow(play, lean) {
  const stick = play.add(bowStick(), 0, 0, 0);
  stick.rotation.z = lean;
  const cos = Math.cos(lean);
  const sin = Math.sin(lean);
  const place = { across: 0, along: 0 };
  let grip = null; // the finger that holds the bow, and where it holds it

  /** A place on the strings, as a point in the world. */
  const spot = (across, along) => ({
    x: MIDDLE.x + cos * across - sin * along,
    y: MIDDLE.y + sin * across + cos * along,
    z: height(along),
  });

  function moveTo(across, along) {
    place.across = clamp(across, ACROSS);
    place.along = clamp(along, ALONG);
    const { x, y, z } = spot(place.across, place.along);
    stick.position.set(x, y, z);
  }

  /** The finger, measured across and along the strings. */
  function finger(p) {
    const at = p.at(NEAR);
    return { across: at.x * cos + at.y * sin, along: at.y * cos - at.x * sin };
  }

  function take(p) {
    const at = finger(p);
    grip = { id: p.id, last: at, across: place.across - at.across, along: place.along - at.along };
  }

  const bow = {
    onMove: null, // (distance) => …, how far the finger moved
    hint: () => ({
      type: 'drag',
      at: spot(place.across, place.along),
      to: spot(place.across > 0 ? -SHOW : SHOW, place.along),
    }),
  };

  play.any({
    down: take,
    move: (p) => {
      if (!grip) take(p); // Another finger let go, this one goes on.
      if (p.id !== grip.id) return;
      const at = finger(p);
      const distance = Math.hypot(at.across - grip.last.across, at.along - grip.last.along);
      grip.last = at;
      moveTo(at.across + grip.across, at.along + grip.along);
      bow.onMove?.(distance);
    },
    up: (p) => {
      if (p.id === grip?.id) grip = null;
    },
  });
  moveTo(0, 0);
  return bow;
}
