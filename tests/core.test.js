import { describe, expect, it, vi } from 'vitest';
import { Matrix4, Scene } from 'three';
import { Fx } from '../src/core/fx.js';
import { Tweens } from '../src/core/tween.js';
import { TUNES, parseTune } from '../src/core/music.js';
import { voiceKey } from '../src/core/voice.js';

describe('animations', () => {
  it('arrive exactly and then report back', async () => {
    const tw = new Tweens();
    const thing = { x: 0 };
    const done = vi.fn();
    tw.to(thing, { x: 10 }, 1, 'outBack').then(done);
    tw.update(0.5);
    await Promise.resolve();
    expect(done).not.toHaveBeenCalled();
    tw.update(0.6);
    await Promise.resolve();
    expect(thing.x).toBe(10);
    expect(done).toHaveBeenCalled();
  });

  it('let the newest one win', () => {
    const tw = new Tweens();
    const thing = { x: 0 };
    tw.to(thing, { x: 10 }, 1);
    tw.to(thing, { x: -5 }, 1);
    for (let i = 0; i < 12; i++) tw.update(0.1);
    expect(thing.x).toBe(-5);
  });

  it('never continue a game that was closed', async () => {
    const tw = new Tweens();
    const next = vi.fn();
    tw.wait(0.1).then(next);
    tw.clear();
    tw.update(1);
    await Promise.resolve();
    expect(next).not.toHaveBeenCalled();
  });
});

describe('sound', () => {
  it('reads tunes', () => {
    expect(parseTune('60 62:2')).toEqual([
      { midi: 60, beats: 1 },
      { midi: 62, beats: 2 },
    ]);
  });

  it('has only real notes', () => {
    for (const notes of Object.values(TUNES)) {
      for (const n of notes) expect(n.midi >= 48 && n.midi <= 84 && n.beats > 0).toBe(true);
    }
  });

  it('finds a recording whatever the punctuation', () => {
    expect(voiceKey('Ciluk... ba!')).toBe('ciluk-ba');
    expect(voiceKey('KINA')).toBe(voiceKey('Kina'));
  });
});

describe('confetti', () => {
  it('does not come back in the next game', () => {
    const fx = new Fx(new Scene());
    fx.burst({ x: 0, y: 0 }, { shape: 'ball', count: 20, size: 1 });
    fx.update(0.1);
    fx.clear();
    fx.burst({ x: 0, y: 0 }, { shape: 'ball', count: 1, size: 1 });
    fx.update(0.1);
    const { mesh } = fx.pools.ball;
    const m = new Matrix4();
    let seen = 0;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      if (m.elements[0] || m.elements[1] || m.elements[2]) seen++;
    }
    expect(seen).toBe(1);
  });
});
