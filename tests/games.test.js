import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAMES } from '../src/games/index.js';
import { NEEDS, VISITORS } from '../src/games/needs.js';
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
    expect(existsSync(`public/pictures/${game.id}.webp`), 'a menu picture: npm run pictures').toBe(true);
    expect(NEEDS[game.id], 'its model files: npm run needs').toBeDefined();
  });

  it('asks only for model files that exist', () => {
    const files = [NEEDS, VISITORS].flatMap((list) => Object.values(list).flat());
    expect(files.filter((f) => !existsSync(`public/models/${f}.bin`))).toEqual([]);
  });
});
