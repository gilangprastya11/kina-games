import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { voiceKey } from '../src/core/voice.js';
import { PHRASES } from '../src/parent/phrases.js';
import { lines, voiceKey as toolKey } from '../tools/voice/lines.mjs';

const all = lines();

describe('spoken lines', () => {
  it('names a line the same way in the game and in the tools', () => {
    for (const [key, text] of Object.entries(all)) {
      expect(voiceKey(text)).toBe(key);
      expect(toolKey(text)).toBe(key);
    }
  });

  it('knows every phrase of the parents corner', () => {
    const phrases = PHRASES.flatMap((p) => p.items);
    expect(phrases.filter((text) => !all[voiceKey(text)])).toEqual([]);
  });

  // The voice itself is private, so it is not on every computer.
  it.runIf(existsSync('family-voice/voice.json'))('has a sound for every line', () => {
    const places = JSON.parse(readFileSync('family-voice/voice.json', 'utf8'));
    expect(Object.keys(all).filter((key) => !places[key])).toEqual([]);
    const ends = Object.values(places).map(([start, length]) => start + length);
    expect(Math.max(...ends)).toBe(statSync('family-voice/voice.bin').size);
  });
});
