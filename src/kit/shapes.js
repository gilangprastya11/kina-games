// Basic rounded shapes that every toy is built from.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toy } from './materials.js';

const asMaterial = (m) => (typeof m === 'string' ? toy(m) : m);

export function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geometry, asMaterial(material));
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

export const group = (...children) => {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
};

export const ball = (r, m, x, y, z) => mesh(new THREE.SphereGeometry(r, 32, 24), m, x, y, z);

export function egg(rx, ry, rz, m, x, y, z) {
  const o = ball(1, m, x, y, z);
  o.scale.set(rx, ry, rz);
  return o;
}

export const box = (w, h, d, m, x, y, z, r = 0.12) =>
  mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);

export const pill = (r, length, m, x, y, z) => mesh(new THREE.CapsuleGeometry(r, length, 8, 20), m, x, y, z);

export const tube = (rTop, rBottom, h, m, x, y, z) =>
  mesh(new THREE.CylinderGeometry(rTop, rBottom, h, 32), m, x, y, z);

export const cone = (r, h, m, x, y, z) => mesh(new THREE.ConeGeometry(r, h, 32), m, x, y, z);

export const ring = (r, thick, m, x, y, z, arc = Math.PI * 2) =>
  mesh(new THREE.TorusGeometry(r, thick, 14, 40, arc), m, x, y, z);

/** Smooth shape spun around the y axis. points: [[radius, y], …] */
export function lathe(points, m, x, y, z, segments = 48) {
  // Three.js wants the outline drawn upwards, or the shape is inside out.
  if (points[0][1] > points.at(-1)[1]) points = [...points].reverse();
  const curve = new THREE.SplineCurve(points.map((p) => new THREE.Vector2(...p)));
  const smooth = curve.getPoints(points.length * 6).map((p) => p.setX(Math.max(0, p.x)));
  return mesh(new THREE.LatheGeometry(smooth, segments), m, x, y, z);
}

/** Bent rope through 3D points, with round ends. */
export function rope(points, r, m) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const o = mesh(new THREE.TubeGeometry(curve, points.length * 8, r, 12), m);
  for (const p of [points[0], points.at(-1)]) o.add(mesh(new THREE.SphereGeometry(r, 12, 10), m, ...p));
  return o;
}

/** Round stick from one point to another. */
export function stick(from, to, r, m) {
  const o = mesh(new THREE.CapsuleGeometry(r, from.distanceTo(to), 6, 14), m);
  o.position.lerpVectors(from, to, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return o;
}

/** Flat outline puffed up into a soft pillow. */
export function puffy(shape, depth, m, x, y, z, bevel = 0.08) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
    curveSegments: 24,
  });
  g.translate(0, 0, -depth / 2);
  return mesh(g, m, x, y, z);
}

export function starShape(r = 1, inner = 0.5, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const d = i % 2 ? r * inner : r;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  }
  s.closePath();
  return s;
}

export function heartShape(s = 1) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.5 * s);
  h.bezierCurveTo(-0.9 * s, 0.05 * s, -0.5 * s, 0.65 * s, 0, 0.25 * s);
  h.bezierCurveTo(0.5 * s, 0.65 * s, 0.9 * s, 0.05 * s, 0, -0.5 * s);
  return h;
}

/** An eighth note: a round head, a stem and a waving flag. */
export function noteShape() {
  const s = new THREE.Shape();
  s.moveTo(0.02, 0.55);
  s.bezierCurveTo(0.08, 0.3, 0.42, 0.26, 0.36, -0.08);
  s.bezierCurveTo(0.3, 0.12, 0.2, 0.16, 0.11, 0.18);
  s.lineTo(0.11, -0.4);
  s.absellipse(-0.13, -0.4, 0.24, 0.18, 0, 0.86, true);
  s.lineTo(0.02, 0.55);
  return s;
}

export function roundedPolygon(points, radius) {
  const s = new THREE.Shape();
  const n = points.length;
  points.forEach((p, i) => {
    const a = new THREE.Vector2(...points[(i + n - 1) % n]);
    const b = new THREE.Vector2(...p);
    const c = new THREE.Vector2(...points[(i + 1) % n]);
    const start = b.clone().add(a.sub(b).setLength(radius));
    const end = b.clone().add(c.sub(b).setLength(radius));
    s[i ? 'lineTo' : 'moveTo'](start.x, start.y);
    s.quadraticCurveTo(b.x, b.y, end.x, end.y);
  });
  s.closePath();
  return s;
}

/**
 * Ball whose radius is decided by `fn(direction)`. Heads, hair and hijabs
 * are all sculpted with it. The seam is hidden at the back.
 */
export function sculpt(fn, m, detail = 112) {
  const g = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.75));
  g.rotateY(-Math.PI / 2);
  const p = g.attributes.position;
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const r = fn(d);
    p.setXYZ(i, d.x * r, d.y * r, d.z * r);
  }
  g.computeVertexNormals();
  return mesh(g, m);
}

export const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;
