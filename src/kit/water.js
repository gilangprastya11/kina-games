// A piece of sea seen from the side: light on top, deep blue below, with a
// wavy surface and soft sunbeams.
import * as THREE from 'three';

export function water({ width = 40, deep = 12, clear = 1, light = '#7fe0ee', dark = '#1f7fc4' } = {}) {
  const uniforms = {
    time: { value: 0 },
    clear: { value: clear },
    size: { value: new THREE.Vector2(width, deep) },
    light: { value: new THREE.Color(light) },
    dark: { value: new THREE.Color(dark) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader:
      'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float time, clear; uniform vec2 size; uniform vec3 light, dark; varying vec2 at;
      void main() {
        float x = (at.x - 0.5) * size.x;
        float below = (1.0 - at.y) * size.y - 0.12;
        float wave = 0.06 * sin(x * 2.1 + time * 1.4) + 0.03 * sin(x * 4.7 - time * 1.9);
        float depth = below - wave;
        if (depth < 0.0) discard;
        float slanted = x + below * 0.45;
        float beams = 0.5 + 0.5 * sin(slanted * 1.3 + 1.2 * sin(time * 0.35 + slanted * 0.5));
        vec3 c = mix(light, dark, smoothstep(0.0, 6.5, depth));
        c += 0.13 * beams * beams * exp(-depth * 0.32);
        c = mix(c, vec3(1.0), 0.75 * (1.0 - smoothstep(0.02, 0.09, depth)));
        gl_FragColor = vec4(c, clear);
        #include <colorspace_fragment>
      }`,
  });
  // The top edge of the sheet is at y = 0.
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, deep).translate(0, -deep / 2, 0), material);
  sheet.castShadow = false;
  return Object.assign(sheet, { flow: (time) => (uniforms.time.value = time) });
}
