import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAMES } from '../src/games/index.js';
import { TUNES } from '../src/core/music.js';
import { animalSound, sfx } from '../src/core/sfx.js';

const places = JSON.parse(readFileSync('public/sounds/effects.json', 'utf8'));
const code = readdirSync('src', { recursive: true })
  .filter((f) => f.endsWith('.js'))
  .map((f) => readFileSync(`src/${f}`, 'utf8'))
  .join('\n');
const used = (pattern) => [...new Set([...code.matchAll(pattern)].map((m) => m[1]))];

describe('sounds', () => {
  it('has every effect the games ask for', () => {
    expect(used(/\bsfx\.(\w+)\(/g).filter((name) => !sfx[name])).toEqual([]);
    expect(used(/\banimalSound\.(\w+)\(/g).filter((name) => !animalSound[name])).toEqual([]);
  });

  it('has a recording for every effect and animal', () => {
    const names = [...Object.keys(sfx), ...Object.keys(animalSound)];
    expect(names.filter((name) => !places[name]?.length)).toEqual([]);
  });

  it('has instrument notes close to every note that is played', () => {
    for (const instrument of ['note', 'bow']) {
      const notes = Object.keys(places)
        .filter((name) => name.startsWith(`${instrument}.`))
        .map((name) => Number(name.split('.')[1]))
        .sort((a, b) => a - b);
      expect(notes.length).toBeGreaterThan(8);
      notes.slice(1).forEach((n, i) => expect(n - notes[i]).toBeLessThanOrEqual(3));
    }
  });

  it('is packed completely', () => {
    const ends = Object.values(places).flatMap((clips) => clips.map(([start, length]) => start + length));
    expect(Math.max(...ends)).toBe(statSync('public/sounds/effects.bin').size);
  });

  it('has a song for every game with music', () => {
    const tunes = [...new Set(GAMES.map((g) => g.tune).filter(Boolean))];
    for (const tune of tunes) {
      expect(TUNES[tune]).toBeDefined();
      expect(existsSync(`public/sounds/music/${tune}.mp3`)).toBe(true);
    }
  });

  it('has every nature sound', () => {
    const list = readFileSync('src/core/ambience.js', 'utf8').match(/PLACES = \{([^}]+)\}/)[1];
    for (const [, name] of list.matchAll(/: '(\w+)'/g))
      expect(existsSync(`public/sounds/nature/${name}.mp3`)).toBe(true);
  });
});
