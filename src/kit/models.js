// Loads the clay models made in Blender (tools/blender) and gives them their
// final look: warm skin, soft cloth, silky hair. The models carry their own
// colours, and in the alpha channel how much light reaches every spot.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const LOOKS = {
  skin: { roughness: 0.7, shade: [0.3, 0.5, 0.55], glow: '#ffd2b8', rim: 0.25, fill: 0.2 },
  hair: { roughness: 0.5, shade: [1, 1, 1], glow: '#c99a80', rim: 0.16 },
  cloth: { roughness: 0.85, shade: [1, 1, 1], glow: '#ffffff', rim: 0.2 },
  plush: { roughness: 0.92, shade: [0.95, 1, 1], glow: '#ffffff', rim: 0.34 },
  vinyl: { roughness: 0.34, shade: [1, 1, 1], glow: '#ffffff', rim: 0.14 },
  shiny: { roughness: 0.14, shade: [1, 1, 1], glow: '#ffffff', rim: 0.12 },
  metal: { roughness: 0.25, metalness: 0.75, shade: [1, 1, 1], glow: '#ffffff', rim: 0.1 },
  leaf: { roughness: 0.7, shade: [0.9, 0.75, 1], glow: '#d8ff9a', rim: 0.18, side: THREE.DoubleSide },
  white: {
    roughness: 0.3,
    shade: [0, 0, 0],
    glow: '#ffffff',
    rim: 0,
    emissive: '#ffffff',
    emissiveIntensity: 0.7,
  },
  line: { roughness: 0.6, shade: [0, 0, 0], glow: '#000000', rim: 0 },
};

const materials = new Map();

/** Shared material for one of the looks above; `tint` colours white models. */
export function clay(look = 'plush', tint = '#ffffff') {
  const key = look + tint;
  if (materials.has(key)) return materials.get(key);
  const { shade, glow, rim, fill = 0, ...rest } = LOOKS[look] ?? LOOKS.plush;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, color: tint, ...rest });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.clayShade = { value: new THREE.Vector3(...shade) };
    shader.uniforms.clayGlow = { value: new THREE.Color(glow) };
    shader.uniforms.clayRim = { value: rim };
    shader.uniforms.clayFill = { value: fill };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 clayShade; uniform vec3 clayGlow; uniform float clayRim; uniform float clayFill;`,
      )
      .replace(
        '#include <aomap_fragment>',
        `float open = vColor.a;
        // Shadows in the folds keep some colour, warmest on skin.
        vec3 fold = pow(vec3(max(open, 0.02)), clayShade);
        reflectedLight.indirectDiffuse *= fold;
        reflectedLight.indirectSpecular *= open * open;
        reflectedLight.directDiffuse *= mix(vec3(1.0), fold, 0.3);
        float edge = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
        // A little light of its own keeps faces bright and friendly.
        reflectedLight.indirectDiffuse += diffuseColor.rgb * clayFill;
        reflectedLight.indirectDiffuse += edge * clayRim * open * mix(diffuseColor.rgb, clayGlow, 0.35);`,
      );
  };
  m.customProgramCacheKey = () => 'clay';
  m.userData.shared = true;
  materials.set(key, m);
  return m;
}

const library = new Map();
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

const load = async (file, into) => {
  const { scene } = await loader.loadAsync(`./models/${file}.glb`);
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.userData.shared = true;
    into.set(o.name || o.parent.name, {
      geometry: o.geometry,
      matrix: o.matrixWorld.clone(),
      look: o.material.name,
    });
  });
};

// Props are spread over a few files.
const FILES = { props: ['garden', 'toys', 'fun'] };

/** Load models by name; `progress` hears how far it is, from 0 to 1. */
export function loadModels(names, progress = () => {}) {
  let done = 0;
  return Promise.all(
    names.map(async (name) => {
      if (library.has(name)) return;
      const pieces = new Map();
      await Promise.all((FILES[name] ?? [name]).map((file) => load(file, pieces)));
      library.set(name, pieces);
      progress(++done / names.length);
    }),
  );
}

export const partNames = (name) => [...library.get(name).keys()];

/** One piece of a model, placed as it was in Blender. */
export function part(name, key, tint) {
  const p = library.get(name)?.get(key);
  if (!p) return null;
  const o = new THREE.Mesh(p.geometry, clay(p.look.split('.')[0], tint));
  p.matrix.decompose(o.position, o.quaternion, o.scale);
  o.castShadow = o.receiveShadow = true;
  o.name = key;
  return o;
}

/**
 * A piece that bends with the arms. The model keeps in its texture coordinates
 * how much every point belongs to the right and to the left arm.
 * `bones` are the body, the right arm, the left arm and both hands, in the pose
 * of the model.
 */
export function bendingPart(name, key, bones) {
  const still = part(name, key);
  const { geometry } = still;
  bones[0].add(still);
  still.updateWorldMatrix(true, false);
  if (!geometry.attributes.skinIndex) {
    const share = geometry.attributes.uv;
    const at = new THREE.Vector3();
    const index = new Uint8Array(share.count * 4);
    const weight = new Float32Array(share.count * 4);
    for (let i = 0; i < share.count; i++) {
      const right = share.getX(i);
      const left = share.getY(i);
      index.set([0, 1, 2, 0], i * 4);
      weight.set([Math.max(0, 1 - right - left), right, left, 0], i * 4);
      if (key !== 'hands') continue;
      // From inside the sleeve to the wrist, the bare arm follows the hand more and more.
      const side = right > left ? 1 : 2;
      still.getVertexPosition(i, at).applyMatrix4(still.matrixWorld);
      const along = -bones[side].worldToLocal(at).y;
      const k = THREE.MathUtils.clamp((along - 0.2) / 0.24, 0, 1);
      index.set([side, side + 2, 0, 0], i * 4);
      weight.set([1 - k, k, 0, 0], i * 4);
    }
    geometry.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  }
  still.removeFromParent();
  const o = new THREE.SkinnedMesh(geometry, still.material);
  o.position.copy(still.position);
  o.quaternion.copy(still.quaternion);
  o.scale.copy(still.scale);
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  o.name = key;
  bones[0].add(o);
  o.updateWorldMatrix(true, false);
  o.bind(new THREE.Skeleton(bones));
  return o;
}

/** A whole model as one group; the pieces are in `.parts`. */
export function model(name) {
  const g = new THREE.Group();
  g.parts = {};
  for (const key of partNames(name)) {
    const o = part(name, key);
    g.add(o);
    g.parts[key] = o;
  }
  return g;
}

/** Give a mesh its own colours, so they can be repainted. */
export function repaint(object, fn) {
  if (!object.geometry.userData.repainted) {
    object.geometry = object.geometry.clone();
    object.geometry.userData = { repainted: true };
    object.geometry.userData.first = object.geometry.attributes.color.clone();
  }
  const { attributes, userData } = object.geometry;
  const [from, to, p] = [userData.first, attributes.color, attributes.position];
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  object.updateMatrix();
  for (let i = 0; i < p.count; i++) {
    c.setRGB(from.getX(i), from.getY(i), from.getZ(i));
    fn(c, v.fromBufferAttribute(p, i).applyMatrix4(object.matrix));
    to.setXYZ(i, c.r, c.g, c.b);
  }
  to.needsUpdate = true;
}
