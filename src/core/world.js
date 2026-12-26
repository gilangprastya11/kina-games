// The rendered worlds behind the games (made with tools/blender/places.py) and
// the light that belongs to each of them.
import * as THREE from 'three';
import { fileUrl } from './files.js';

// `line`: where the floor meets the distance, as a part of the picture's height.
// `deep`: how far behind the players that is.
const outdoors = { line: 0.5, deep: 26, dark: 0.42 };
const room = { line: 0.335, deep: 5, dark: 0.36, shadow: '#4a2410', sky: '#fff1de' };
export const WORLDS = {
  meadow: { ...outdoors, sky: '#d3eaff', bounce: '#a5d474', shadow: '#0f2c08' },
  farm: { ...outdoors, sky: '#d8ecff', bounce: '#b3cf72', shadow: '#0f2c08' },
  sunset: { ...outdoors, sky: '#ffe2c4', bounce: '#e0b060', shadow: '#3a2208' },
  beach: { line: 0.35, deep: 9, dark: 0.32, sky: '#d6f0ff', bounce: '#f2d9a8', shadow: '#6b4a22' },
  street: { line: 0.253, deep: 5, dark: 0.36, sky: '#eaf4ff', bounce: '#ead2b4', shadow: '#2a2430' },
  clouds: { line: 0.35, deep: 26, dark: 0.2, sky: '#e2f1ff', bounce: '#ffffff', shadow: '#5f86b5' },
  nursery: { ...room, bounce: '#ecc79a' },
  kitchen: { ...room, bounce: '#ecc79a' },
  salon: { ...room, sky: '#fff0f3', bounce: '#f3bfcf', shadow: '#5a1f35' },
  bath: { ...room, sky: '#effaff', bounce: '#c5e6ee', shadow: '#1f4a5c' },
  party: { ...room, bounce: '#e6b3b8', shadow: '#3a1540' },
  bedroom: { ...room, bounce: '#e0ba94' },
  night: { ...room, dark: 0.5, sky: '#8f9be0', bounce: '#5a4a80', shadow: '#0a0820' },
  space: { line: 0.5, deep: 26, dark: 0, sky: '#dfe0ff', bounce: '#8a7fe0', shadow: '#000000' },
};
const RATIO = 1.6;

const loader = new THREE.TextureLoader();
const pictures = new Map();

/** Load a world's picture once; games wait for it behind the closing curtain. */
export function loadWorld(name) {
  if (!pictures.has(name)) {
    pictures.set(
      name,
      loader.loadAsync(fileUrl(`worlds/${name}.webp`)).then((t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.userData = { shared: true };
        return t;
      }),
    );
    // Try again next time if it failed.
    pictures.get(name).catch(() => pictures.delete(name));
  }
  return pictures.get(name);
}

export class World {
  constructor(stage) {
    this.stage = stage;
    this.uniforms = {
      a: { value: null },
      b: { value: null },
      mixed: { value: 0 },
      size: { value: new THREE.Vector2(1, 1) },
      shift: { value: new THREE.Vector2(0, 0) },
      light: { value: new THREE.Color(1, 1, 1) },
    };
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D a, b; uniform float mixed; uniform vec3 light; uniform vec2 size, shift; varying vec2 at;
        void main() {
          vec2 p = clamp((at - 0.5) * size + shift, 0.001, 0.999);
          vec3 c = texture2D(a, p).rgb;
          if (mixed > 0.001) c = mix(c, texture2D(b, p).rgb, mixed);
          gl_FragColor = vec4(c * light, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.sheet.frustumCulled = false;
    this.sheet.renderOrder = -1000;
    this.sheet.visible = false;
    stage.scene.add(this.sheet);
    this.floor = null;
  }

  /** Show a world. Without its picture the game still works, on a plain sky. */
  async show(name) {
    const picture = await loadWorld(name).catch(() => null);
    if (!picture) return this.hide();
    // Big pictures take a lot of memory: keep only this one on the graphics chip.
    for (const old of [this.uniforms.a.value, this.uniforms.b.value]) if (old !== picture) old?.dispose();
    this.uniforms.b.value = null;
    this.name = name;
    this.uniforms.a.value = picture;
    this.uniforms.mixed.value = 0;
    this.sheet.visible = true;
    this.floor = null; // set by play.ground
    this.uniforms.light.value.setRGB(1, 1, 1);
    this.horizon = null; // or a fixed height on the screen, 0 to 1
    this.other = null;
    this.stage.lightLike(WORLDS[name]);
  }

  /** Prepare a second world to melt into; then set `blend` from 0 to 1. */
  async prepare(name) {
    const here = this.name;
    const picture = await loadWorld(name).catch(() => null);
    if (!picture || this.name !== here) return;
    this.uniforms.b.value = picture;
    this.other = name;
  }

  /** Colour filter over the picture: a dark blue one turns day into night. */
  filter(r, g, b) {
    this.uniforms.light.value.setRGB(r, g, b);
  }

  set blend(k) {
    if (!this.other) return;
    this.uniforms.mixed.value = k;
    this.stage.lightLike(WORLDS[this.name], WORLDS[this.other], k);
  }

  hide() {
    this.sheet.visible = false;
    this.name = null;
  }

  /** Line the picture up with the 3D floor, on any screen shape. */
  update(time) {
    if (!this.sheet.visible) return;
    const { stage } = this;
    const { line, deep } = WORLDS[this.name];
    let wanted = this.horizon ?? line * 0.9;
    if (this.floor !== null && this.horizon === null) {
      const far = stage.toScreen(new THREE.Vector3(stage.camera.position.x, this.floor, -deep));
      wanted = THREE.MathUtils.clamp(1 - far.y / stage.height, 0.12, 0.75);
    }
    const screen = stage.width / stage.height;
    // Picture height in screens: enough to fill the space above, below and beside.
    const tall = Math.max(wanted / line, (1 - wanted) / (1 - line), screen / RATIO) * 1.02;
    this.uniforms.size.value.set(screen / (tall * RATIO), 1 / tall);
    const sway = (1 - screen / (tall * RATIO)) * 0.08;
    this.uniforms.shift.value.set(0.5 + Math.sin(time * 0.12) * sway, line + (0.5 - wanted) / tall);
  }
}
