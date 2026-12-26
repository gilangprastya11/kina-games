// Loads the clay models made in Blender (tools/blender) and hands out their
// pieces. People and animals are one file each, like `kina`. Props and food are
// one small file per thing, like `props/bush` and `food/apel`.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { fileUrl } from '../core/files.js';
import { clay } from './clay.js';

const library = new Map(); // `kina`, `props` or `food` -> its pieces by name
const loads = new Map(); // file -> promise
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/** Every file whose pieces were used, for the tests. */
export const used = new Set();

async function load(file) {
  const { scene } = await loader.loadAsync(fileUrl(`models/${file}.bin`));
  const name = file.split('/')[0];
  if (!library.has(name)) library.set(name, new Map());
  const pieces = library.get(name);
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.userData.shared = true;
    pieces.set(o.name || o.parent.name, {
      file,
      geometry: o.geometry,
      matrix: o.matrixWorld.clone(),
      look: o.material.name,
    });
  });
}

/** Load a model once; after a failure the next call tries again. */
export function loadModel(file) {
  if (!loads.has(file)) {
    loads.set(file, load(file));
    loads.get(file).catch(() => loads.delete(file));
  }
  return loads.get(file);
}

export const loadModels = (files) => Promise.all(files.map(loadModel));

export const partNames = (name) => [...library.get(name).keys()];

/** One piece of a model, placed as it was in Blender. */
export function part(name, key, tint) {
  const p = library.get(name)?.get(key);
  used.add(p ? p.file : `${name}/${key}`);
  if (!p) return null;
  const o = new THREE.Mesh(p.geometry, clay(p.look.split('.')[0], tint));
  p.matrix.decompose(o.position, o.quaternion, o.scale);
  o.castShadow = o.receiveShadow = true;
  o.name = key;
  return o;
}
