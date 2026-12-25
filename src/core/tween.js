// Small animation helper. Every game gets its own Tweens, so leaving a game
// stops all of its animations at once.

const c1 = 1.70158;
const c3 = c1 + 1;

export const ease = {
  linear: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  outBack: (t) => 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2,
  inBack: (t) => c3 * t ** 3 - c1 * t * t,
  outElastic: (t) =>
    t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin(((t * 10 - 0.75) * 2 * Math.PI) / 3) + 1,
  outBounce: (t) => {
    const n = 7.5625;
    const d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
  // Goes to the target and comes back: used for squashes and nods.
  yoyo: (t) => Math.sin(t * Math.PI),
};

export class Tweens {
  constructor() {
    this.list = [];
  }

  /** Animate number properties of `target`. Resolves when finished. */
  to(target, props, duration = 0.4, easing = 'out', { delay = 0, onUpdate } = {}) {
    const keys = Object.keys(props);
    // A newer animation of the same property replaces the older one.
    for (const old of this.list) {
      if (old.target === target) old.keys = old.keys.filter((k) => !keys.includes(k));
    }
    return new Promise((resolve) => {
      this.list.push({
        target,
        props,
        keys,
        duration,
        fn: ease[easing],
        time: -delay,
        from: null,
        onUpdate,
        resolve,
      });
    });
  }

  /** Scale all three axes of an object together. */
  scale(object, s, duration = 0.4, easing = 'outBack', options) {
    return this.to(object.scale, { x: s, y: s, z: s }, duration, easing, options);
  }

  wait(seconds) {
    return this.to({}, {}, seconds, 'linear');
  }

  stop(target) {
    this.list = this.list.filter((t) => t.target !== target);
  }

  clear() {
    this.list = [];
  }

  update(dt) {
    const running = this.list;
    this.list = [];
    const done = [];
    for (const t of running) {
      t.time += dt;
      if (t.time < 0) {
        this.list.push(t);
        continue;
      }
      t.from ??= Object.fromEntries(t.keys.map((k) => [k, t.target[k]]));
      const p = t.duration > 0 ? Math.min(1, t.time / t.duration) : 1;
      const e = t.fn(p);
      for (const k of t.keys) {
        t.target[k] = t.from[k] + (t.props[k] - t.from[k]) * e;
      }
      t.onUpdate?.(p);
      if (p < 1) this.list.push(t);
      else done.push(t);
    }
    for (const t of done) t.resolve();
  }
}
