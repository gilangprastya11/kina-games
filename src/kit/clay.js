// The final look of the clay models: warm skin, soft cloth, silky hair. The models
// carry their own colours, and in the alpha channel how much light reaches every spot.
import * as THREE from 'three';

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
