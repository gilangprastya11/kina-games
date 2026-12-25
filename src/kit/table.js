// The kitchen table that people sit behind.
import * as THREE from 'three';
import { box } from './shapes.js';

/** Yellow checked table cloth. */
function gingham() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fffaf0';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#ffc95a99';
  g.fillRect(0, 0, 64, 128);
  g.fillRect(0, 0, 128, 64);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(34, 9);
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
}

export function tableCloth() {
  const cloth = box(60, 16, 1.3, gingham(), 0, -7.35, 0.4, 0.2);
  cloth.castShadow = false;
  return cloth;
}
