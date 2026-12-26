// The one renderer, camera and light rig that every screen shares.
import * as THREE from 'three';
import { World } from './world.js';

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    this.box = { w: 6, h: 6, x: 0, y: 0, tilt: 0.12 };
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.slowTime = 0;
    this.shake = 0;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(photoStudio(), 0.03).texture;
    pmrem.dispose();

    this.addLights();
    this.setBackground('#9fd3ff', '#e8f6ff');
    this.world = new World(this);
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  addLights() {
    this.hemi = new THREE.HemisphereLight('#ffffff', '#ffd9c2', 1);
    this.sun = new THREE.DirectionalLight('#ffeccd', 3);
    this.sun.castShadow = true;
    // A phone shows a small picture, so a quarter of the shadow work is enough.
    const phone = Math.min(window.innerWidth, window.innerHeight) < 600;
    this.sun.shadow.mapSize.setScalar(phone ? 1024 : 2048);
    this.sun.shadow.radius = phone ? 3 : 6;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    // A cool light from behind draws a bright line around everybody.
    this.back = new THREE.DirectionalLight('#dfeaff', 1.1);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.back);
    this.lightLike({ sky: '#ffffff', bounce: '#ffd9c2' });
    this.setLight(1);
  }

  /** Take over the colours of a world, or of a mix of two. */
  lightLike(world, other, k = 0) {
    this.hemi.color.set(world.sky);
    this.hemi.groundColor.set(world.bounce);
    this.shadowColour = new THREE.Color(world.shadow ?? '#33201a');
    this.shadowDark = world.dark ?? 0.35;
    if (!other) return;
    this.hemi.color.lerp(new THREE.Color(other.sky), k);
    this.hemi.groundColor.lerp(new THREE.Color(other.bounce), k);
  }

  /** 1 = day, 0 = night. */
  setLight(k) {
    this.hemi.intensity = 0.5 + 1.0 * k;
    this.sun.intensity = 0.3 + 2.4 * k;
    this.back.intensity = 0.7 + 0.5 * k;
    this.scene.environmentIntensity = 0.14 + 0.56 * k;
  }

  /** Two-colour vertical gradient behind everything. */
  setBackground(top, bottom) {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, 2, 256);
    this.scene.background?.dispose?.();
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = texture;
  }

  /**
   * Make sure a w × h window of the world, centred on (x, y, 0), is visible
   * on any screen shape. `tilt` raises the camera (radians).
   */
  frame(box) {
    this.box = { x: 0, y: 0, tilt: 0.12, ...box };
    this.placeCamera();
  }

  placeCamera() {
    const { w, h, x, y, tilt } = this.box;
    const { camera } = this;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(h / 2 / half, w / 2 / (half * camera.aspect));
    camera.position.set(x, y + Math.sin(tilt) * distance, Math.cos(tilt) * distance);
    camera.lookAt(x, y, 0);
    camera.updateMatrixWorld();

    const size = Math.max(w, h) * 0.75;
    this.sun.position.set(x - size * 0.6, y + size * 1.5, size * 1.3);
    this.sun.target.position.set(x, y, 0);
    this.back.position.set(x + size * 0.9, y + size * 0.8, -size * 1.1);
    const s = this.sun.shadow.camera;
    Object.assign(s, { left: -size, right: size, top: size, bottom: -size, near: 0.1, far: size * 5 });
    s.updateProjectionMatrix();
  }

  /** Visible world rectangle on the plane z = `z`. */
  edges(z = 0) {
    const at = (nx, ny) => this.toWorld(nx, ny, z);
    return { left: at(-1, 0).x, right: at(1, 0).x, top: at(0, 1).y, bottom: at(0, -1).y };
  }

  /** Point on the plane z = `z` under a normalised screen position. */
  toWorld(nx, ny, z = 0) {
    const p = new THREE.Vector3(nx, ny, 0.5).unproject(this.camera);
    const dir = p.sub(this.camera.position);
    const t = (z - this.camera.position.z) / dir.z;
    return this.camera.position.clone().addScaledVector(dir, t);
  }

  /** Screen pixels of a world position. */
  toScreen(world) {
    const v = world.clone().project(this.camera);
    return { x: ((v.x + 1) / 2) * this.width, y: ((1 - v.y) / 2) * this.height };
  }

  /** How many screen pixels one world unit covers at a given position. */
  pixelsPerUnit(world) {
    const d = this.camera.position.distanceTo(world);
    return this.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360) * d);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.placeCamera();
    this.onResize?.();
  }

  /** Lower the resolution a little if the tablet cannot keep up. */
  adapt(dt) {
    this.slowTime = dt > 1 / 38 ? this.slowTime + dt : Math.max(0, this.slowTime - dt * 2);
    if (this.slowTime > 2.5 && this.pixelRatio > 1) {
      this.pixelRatio = Math.max(1, this.pixelRatio - 0.35);
      this.slowTime = 0;
      this.renderer.setPixelRatio(this.pixelRatio);
      this.renderer.setSize(this.width, this.height, false);
    }
  }

  render() {
    this.world.update(performance.now() / 1000);
    this.renderer.render(this.scene, this.camera);
  }
}

/** What shiny things reflect: a soft sky, a warm floor and two big windows. */
function photoStudio() {
  const room = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader:
        'varying float h; void main() { h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying float h; void main() {
        vec3 c = mix(vec3(0.85, 0.72, 0.6), vec3(0.75, 0.9, 1.15), smoothstep(-0.25, 0.35, h));
        gl_FragColor = vec4(c * 0.75, 1.0);
      }`,
    }),
  );
  room.add(dome);
  for (const [x, y, z, w, h, power] of [
    [-9, 9, 9, 7, 7, 9],
    [11, 5, 6, 3, 8, 3.5],
    [4, 8, -12, 10, 3, 4],
  ]) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power * 0.96, power * 0.9) });
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    pane.position.set(x, y, z);
    pane.lookAt(0, 0, 0);
    room.add(pane);
  }
  return room;
}
