// A dark evening over the whole screen, with round holes of light in it. The
// first light is the flashlight; the others stay on around found friends.
import * as THREE from 'three';

const LIGHTS = 8;

export class Darkness {
  constructor(stage) {
    this.stage = stage;
    this.lights = []; // { at: THREE.Vector3, r } in world units
    this.from = new THREE.Vector3(); // where the beam starts
    this.uniforms = {
      lights: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector3(0, 0, 0)) },
      from: { value: new THREE.Vector2() },
      wide: { value: 1 },
      dark: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform vec3 lights[${LIGHTS}]; uniform vec2 from; uniform float wide, dark; varying vec2 at;
        float hole(vec2 p, vec3 light) {
          return light.z > 0.0 ? smoothstep(light.z, light.z * 0.72, distance(p, light.xy)) : 0.0;
        }
        void main() {
          vec2 p = at * vec2(wide, 1.0);
          float torch = hole(p, lights[0]);
          float open = torch;
          for (int i = 1; i < ${LIGHTS}; i++) open = max(open, hole(p, lights[i]));
          // The beam grows from the flashlight to its round spot.
          vec2 way = lights[0].xy - from;
          float along = clamp(dot(p - from, way) / dot(way, way), 0.0, 1.0);
          float half_ = mix(0.03, lights[0].z * 0.95, along);
          float beam = smoothstep(half_, half_ * 0.6, distance(p, from + way * along)) * 0.32;
          vec3 night = vec3(0.045, 0.07, 0.2);
          vec3 warm = vec3(1.0, 0.88, 0.55);
          float shade = dark * (1.0 - max(open, beam));
          float glow = dark * 0.12 * max(torch, beam);
          float a = shade + glow;
          gl_FragColor = vec4((night * shade + warm * glow) / max(a, 0.001), a);
          #include <colorspace_fragment>
        }`,
    });
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.sheet.frustumCulled = false;
    this.sheet.renderOrder = 40;
  }

  set dark(k) {
    this.uniforms.dark.value = k;
  }

  /** World positions become places on the screen; call it every frame. */
  update() {
    const { stage, uniforms } = this;
    const place = (world) => {
      const s = stage.toScreen(world);
      return [s.x / stage.height, 1 - s.y / stage.height];
    };
    uniforms.wide.value = stage.width / stage.height;
    uniforms.from.value.set(...place(this.from));
    uniforms.lights.value.forEach((light, i) => {
      const mine = this.lights[i];
      if (mine) light.set(...place(mine.at), (mine.r * stage.pixelsPerUnit(mine.at)) / stage.height);
      else light.setZ(0);
    });
  }
}
