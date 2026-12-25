// The family. Their looks are modelled in tools/blender/people.py; this file
// holds their names and what the games need to know about them.
import { makePerson } from './person.js';

export const FAMILY = {
  kina: {
    name: 'KINA',
    skin: '#f6bd97',
    shirt: '#ffbf3f',
    bodyHeight: 1.18,
    size: 0.92,
  },
  mamah: {
    name: 'MAMAH',
    skin: '#efb48d',
    hijab: '#a9705f',
    shirt: '#f7a8a0',
    bodyHeight: 1.42,
  },
  ayah: {
    name: 'AYAH',
    skin: '#e8a87f',
    shirt: '#3f4a63',
    width: 1.14,
    bodyHeight: 1.5,
    size: 1.05,
    mouthY: -0.52,
    rest: 'open',
  },
  bubu: { name: 'BUBU', skin: '#f3b892', shirt: '#ff9f43', bodyHeight: 1.38 },
  raline: {
    name: 'RALINE',
    skin: '#fbcba8',
    shirt: '#b48cf5',
    bodyHeight: 1.2,
    size: 0.95,
  },
  akung: {
    name: 'AKUNG',
    skin: '#dfa07a',
    shirt: '#2fae9b',
    glasses: '#5a5c70',
    mouthY: -0.51,
    width: 1.08,
    bodyHeight: 1.44,
  },
  uti: {
    name: 'UTI',
    skin: '#edb18c',
    shirt: '#e56bb8',
    glasses: '#d9708f',
    bodyHeight: 1.36,
  },
  nenek: {
    name: 'NENEK',
    skin: '#e9ab86',
    hijab: '#9ed08f',
    shirt: '#ffd98a',
    glasses: '#d99a3a',
    bodyHeight: 1.36,
  },
};

export const FAMILY_IDS = Object.keys(FAMILY);
export const WORDS = FAMILY_IDS.map((id) => FAMILY[id].name);

export const member = (id, change = {}) => makePerson({ id, ...FAMILY[id], ...change });
