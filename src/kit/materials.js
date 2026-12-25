// Soft vinyl-toy materials. The faint glowing edge is what makes the toys
// look rounded and warm instead of like plain plastic.
import * as THREE from 'three';

const cache = new Map();

function addRim(material, strength) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rim = { value: strength };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float rim;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float edge = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.6);
        totalEmissiveRadiance += (diffuseColor.rgb * 0.8 + 0.12) * edge * rim;`,
      );
  };
  material.customProgramCacheKey = () => 'rim';
  return material;
}

/** Shared material for a colour. Use `own: true` if a game will change it. */
export function toy(color, options = {}) {
  const { rough = 0.48, rim = 0.32, own = false, ...rest } = options;
  const key = JSON.stringify([
    color,
    rough,
    rim,
    rest.side,
    rest.transparent,
    rest.opacity,
    rest.emissive,
    rest.metalness,
    rest.vertexColors,
  ]);
  if (!own && !rest.map && cache.has(key)) return cache.get(key);
  const material = addRim(new THREE.MeshStandardMaterial({ color, roughness: rough, ...rest }), rim);
  if (!own && !rest.map) {
    material.userData.shared = true;
    cache.set(key, material);
  }
  return material;
}

export const glossy = (color, options) => toy(color, { rough: 0.16, ...options });

export const glow = (color, strength = 0.6) =>
  toy(color, { emissive: color, own: true, emissiveIntensity: strength });

let bubbleMaterial;
/** Thin soap film with rainbow colours. */
export function soap() {
  bubbleMaterial ??= new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.03,
    transparent: true,
    opacity: 0.32,
    iridescence: 1,
    iridescenceIOR: 1.6,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 620,
    envMapIntensity: 3.2,
    depthWrite: false,
  });
  bubbleMaterial.userData.shared = true;
  return bubbleMaterial;
}
