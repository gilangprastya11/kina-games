// Everything the games say that is worth recording in your own voice.
import { WORDS } from '../characters/family.js';

export const NUMBERS = [
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
];

export const PHRASES = [
  { title: 'Nama keluarga', items: WORDS },
  {
    title: 'Seruan',
    items: ['Ciluk... ba!', 'Hore!', 'Pintar!', 'Hebat!', 'Kina hebat!', 'Asyik!', 'Nyam nyam!'],
  },
  { title: 'Angka', items: NUMBERS },
  { title: 'Warna', items: ['Merah!', 'Kuning!', 'Biru!', 'Hijau!', 'Ungu!', 'Oranye!'] },
  {
    title: 'Hewan',
    items: ['Sapi', 'Kucing', 'Ayam', 'Bebek', 'Domba', 'Gajah'].flatMap((a) => [a, `Mana ${a}?`]),
  },
  {
    title: 'Planet',
    items: ['Merkurius', 'Venus', 'Bumi', 'Mars', 'Jupiter', 'Saturnus', 'Uranus', 'Neptunus', 'Matahari'],
  },
];
