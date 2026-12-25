// Chubby balloon letters with sleepy-friendly faces.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLYPHS, splitCorners } from './strokes.js';
import { toy, glossy } from './materials.js';
import { ball, group, mesh, ring } from './shapes.js';

export const LETTER_COLOURS = ['#f2547d', '#ffb52e', '#3fa9f5', '#5cc46a', '#9b6ff0', '#ff7f45', '#1fc1b4'];

const cache = new Map();

export function strokeGeometry(points, r) {
  const parts = [];
  const v = (p) => new THREE.Vector3(p[0], p[1], 0);
  for (const piece of splitCorners(points)) {
    const curve = new THREE.CatmullRomCurve3(piece.map(v), false, 'centripetal');
    parts.push(new THREE.TubeGeometry(curve, Math.max(2, piece.length), r, 14));
    for (const end of [piece[0], piece.at(-1)]) {
      const s = new THREE.SphereGeometry(r, 16, 12);
      s.translate(end[0], end[1], 0);
      parts.push(s);
    }
  }
  return mergeGeometries(parts);
}

/** Geometry for a letter or number, centred, `size` tall. */
export function glyphGeometry(char, size = 1, thick = 0.13) {
  const key = `${char}|${size}|${thick}`;
  if (!cache.has(key)) {
    const { w, strokes } = GLYPHS[char];
    const g = mergeGeometries(strokes.map((s) => strokeGeometry(s, thick)));
    g.translate(-w / 2, -0.5, 0);
    g.scale(size, size, size);
    cache.set(key, g);
  }
  return cache.get(key).clone();
}

export const glyphWidth = (char, size = 1, thick = 0.13) => (GLYPHS[char].w + thick * 2) * size;

/** 3D letter; `face: true` gives it eyes and a smile. */
export function makeLetter(char, color, { size = 1, thick = 0.13, face = false, material } = {}) {
  const g = group(mesh(glyphGeometry(char, size, thick), material ?? glossy(color, { rough: 0.3 })));
  if (face) {
    const f = group();
    const s = size;
    for (const side of [-1, 1]) {
      f.add(ball(0.085 * s, '#ffffff', side * 0.1 * s, 0, 0));
      f.add(ball(0.05 * s, glossy('#2b1d2e'), side * 0.095 * s, 0, 0.05 * s));
    }
    const smile = ring(0.06 * s, 0.014 * s, toy('#7a2440'), 0, -0.08 * s, 0.03 * s, Math.PI);
    smile.rotation.z = Math.PI;
    f.add(smile);
    const [x, y] = facePoint(char);
    f.position.set(x * s, y * s, thick * s * 0.95);
    g.add(f);
    g.userData.face = f;
  }
  return g;
}

/** A spot that lies on a thick part of the letter. */
function facePoint(char) {
  const { w, strokes } = GLYPHS[char];
  const all = strokes.flat();
  const best = all.reduce((a, b) => {
    const d = (p) => Math.abs(p[0] - w / 2) + Math.abs(p[1] - 0.62) * 1.2;
    return d(b) < d(a) ? b : a;
  });
  return [best[0] - w / 2, best[1] - 0.5];
}

/** Number of any length as one group. */
export function makeNumber(n, color, options = {}) {
  const { size = 1, thick = 0.13, gap = 0.12 } = options;
  const g = group();
  const chars = String(n).split('');
  const widths = chars.map((c) => glyphWidth(c, size, thick));
  let x = -(widths.reduce((a, b) => a + b, 0) + gap * size * (chars.length - 1)) / 2;
  chars.forEach((c, i) => {
    const l = makeLetter(c, color, options);
    l.position.x = x + widths[i] / 2;
    x += widths[i] + gap * size;
    g.add(l);
  });
  return g;
}
