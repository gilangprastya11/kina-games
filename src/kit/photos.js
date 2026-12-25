// Real family photos. They come from the family-photos folder when the game
// is built, and are never part of the public code. Without them the games
// use the 3D family only.
import * as THREE from 'three';
import { box, group, mesh, ball } from './shapes.js';

const files = import.meta.glob('/family-photos/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** [{ who: 'kina', url }] — the name comes from the file, e.g. kina-1.jpg */
export const PHOTOS = Object.entries(files).map(([path, url]) => ({
  who: path
    .split('/')
    .pop()
    .replace(/[-_ ]?\d*\.\w+$/, '')
    .toLowerCase(),
  url,
}));

const loader = new THREE.TextureLoader();

export function photoFrame({ url }, size = 3) {
  const texture = loader.load(url);
  texture.colorSpace = THREE.SRGBColorSpace;
  const picture = mesh(
    new THREE.PlaneGeometry(size * 0.86, size * 0.86),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
    0,
    0,
    0.17,
  );
  picture.castShadow = false;
  const g = group(box(size, size, 0.3, '#fff7ea', 0, 0, 0, 0.14), picture);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const k = (i / (n - 1) - 0.5) * size;
    for (const [x, y] of [
      [k, size / 2],
      [k, -size / 2],
      [size / 2, k],
      [-size / 2, k],
    ])
      g.add(ball(size * 0.05, '#f2547d', x, y, 0.08));
  }
  return g;
}
