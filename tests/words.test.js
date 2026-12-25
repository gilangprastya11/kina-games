import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/characters/family.js';
import { GLYPHS, advance } from '../src/kit/strokes.js';
import { bestSlot } from '../src/games/huruf.js';

describe('family words', () => {
  it('are the eight words Ayah asked for', () => {
    expect([...WORDS].sort()).toEqual(
      ['KINA', 'MAMAH', 'AYAH', 'BUBU', 'RALINE', 'AKUNG', 'UTI', 'NENEK'].sort(),
    );
  });

  it('only use letters that can be drawn', () => {
    for (const char of new Set(WORDS.join(''))) expect(GLYPHS[char], char).toBeDefined();
  });
});

describe('putting letters in place', () => {
  const slots = [
    { char: 'A', x: 0, y: 0, filled: false },
    { char: 'M', x: 1, y: 0, filled: false },
    { char: 'A', x: 2, y: 0, filled: false },
  ];

  it('accepts either of two equal letters', () => {
    expect(bestSlot(slots, 'A', 0.2, 0, 1)).toBe(slots[0]);
    expect(bestSlot(slots, 'A', 1.8, 0, 1)).toBe(slots[2]);
  });

  it('skips other letters, full places and places too far away', () => {
    expect(bestSlot(slots, 'M', 0, 0, 0.5)).toBeNull();
    expect(bestSlot([{ ...slots[0], filled: true }], 'A', 0, 0, 1)).toBeNull();
  });
});

describe('tracing', () => {
  it.each('123456789'.split(''))('number %s can be written to the end', (n) => {
    for (const stroke of GLYPHS[n].strokes) {
      let index = 0;
      for (const point of stroke) index = advance(stroke, index, point);
      expect(index).toBe(stroke.length - 1);
    }
  });

  it('does not jump to the end when the finger starts there', () => {
    const line = Array.from({ length: 40 }, (_, i) => [i / 10, 0]);
    expect(advance(line, 0, line.at(-1))).toBe(0);
  });
});
