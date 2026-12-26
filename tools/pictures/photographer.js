// Photographs one toy at a time, on a see-through background.
import * as THREE from 'three';
import { cutOut } from './cut-out.js';

const SIZE = 840; // drawn large, then made smaller for smooth edges

export class Photographer {
  constructor({ renderer, scene: world }) {
    this.renderer = renderer;
    this.target = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4, colorSpace: THREE.SRGBColorSpace });
    this.camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
    this.scene = new THREE.Scene();
    this.scene.environment = world.environment;
    this.scene.environmentIntensity = 0.75;
    const sun = new THREE.DirectionalLight('#fff3df', 2.4);
    sun.position.set(-3, 5, 6);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#ffd9c2', 1.4), sun);
  }

  /** The picture as a webp file in text form. */
  picture(toy) {
    const { renderer, target, camera, scene } = this;
    scene.add(toy);
    const ball = new THREE.Box3().setFromObject(toy).getBoundingSphere(new THREE.Sphere());
    const d = (ball.radius * 0.94) / Math.sin((camera.fov * Math.PI) / 360);
    camera.position.set(ball.center.x, ball.center.y + d * 0.12, ball.center.z + d);
    camera.lookAt(ball.center);

    const pixels = new Uint8Array(SIZE * SIZE * 4);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
    renderer.setRenderTarget(null);
    scene.remove(toy);
    return cutOut(pixels, SIZE).toDataURL('image/webp', 0.86);
  }
}
