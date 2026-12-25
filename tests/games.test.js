import { describe, expect, it } from 'vitest';
import { GAMES } from '../src/games/index.js';
import { TUNES } from '../src/core/music.js';

describe('the shelf of games', () => {
  it('has at least 20 different games', () => {
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
    expect(GAMES.length).toBeGreaterThanOrEqual(20);
  });

  it.each(GAMES.map((g) => [g.id, g]))('%s is complete', (_, game) => {
    expect(game.title).toBeTruthy();
    expect(game.say).toBeTruthy();
    expect(game.sky).toHaveLength(2);
    expect(game.mat).toMatch(/^#[0-9a-f]{6}$/);
    expect(typeof game.icon).toBe('function');
    expect(typeof game.start).toBe('function');
    if (game.tune) expect(TUNES[game.tune]).toBeDefined();
  });
});
