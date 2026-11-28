// SPDX-FileCopyrightText: 2026 Marco Huanca
// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  CanvasTexture,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { $avatar, $viewerReady } from '../stores/outfit';
import { AvatarController } from './AvatarController';
import { AdaptiveQuality } from './perf/AdaptiveQuality';

function contactShadow(): Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.35)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  const mesh = new Mesh(
    new PlaneGeometry(1.1, 1.1),
    new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.001;
  return mesh;
}

export class Viewer {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 0.1, 50);
  private controls: OrbitControls;
  private avatar: AvatarController;
  private quality: AdaptiveQuality;
  private frameId = 0;
  private lastTime = 0;
  private unsubs: (() => void)[] = [];
  private resizeObserver: ResizeObserver;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.quality = new AdaptiveQuality(this.renderer, () => this.resize());

    this.scene.add(new HemisphereLight(0xffffff, 0x8a8478, 1.6));
    const key = new DirectionalLight(0xffffff, 2.2);
    key.position.set(1.5, 3, 2);
    this.scene.add(key, contactShadow());

    this.avatar = new AvatarController($avatar.get(), () => {
      $viewerReady.set(true);
      this.requestRender();
    });
    this.scene.add(this.avatar.root);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 7;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = Math.PI / 2 + 0.05;
    this.controls.addEventListener('change', this.requestRender);

    this.frame(this.avatar.heightM, true);

    this.unsubs.push(
      $avatar.listen((a) => {
        this.avatar.setAvatar(a);
        this.requestRender();
      }),
    );

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
    if (import.meta.env.DEV) (window as unknown as { __viewer: Viewer }).__viewer = this;
  }

  preloadGender(g: Parameters<AvatarController['preload']>[0]) {
    this.avatar.preload(g);
  }

  private framedHeight = 0;

  /**
   * Frames the body. On height changes the camera follows the target and
   * scales its distance, keeping the user's relative zoom and angle.
   */
  private frame(heightM: number, initial = false) {
    const targetY = heightM * 0.52;
    const fov = (this.camera.fov * Math.PI) / 180;
    const fit = (h: number) => (h * 0.62) / Math.tan(fov / 2);
    if (initial) {
      this.controls.target.set(0, targetY, 0);
      const d = fit(heightM);
      this.camera.position.set(0.25 * d, targetY + 0.1, d);
    } else {
      const offset = this.camera.position.clone().sub(this.controls.target);
      offset.multiplyScalar(fit(heightM) / fit(this.framedHeight));
      this.controls.target.set(0, targetY, 0);
      this.camera.position.copy(this.controls.target).add(offset);
    }
    this.framedHeight = heightM;
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.requestRender();
  }

  /** Render on demand: schedules a single frame if none is pending. */
  requestRender = () => {
    if (this.frameId) return;
    this.frameId = requestAnimationFrame(this.tick);
  };

  private tick = (now: number) => {
    this.frameId = 0;
    const dt = this.lastTime ? Math.min((now - this.lastTime) / 1000, 0.1) : 1 / 60;
    this.lastTime = now;

    const animating = this.avatar.update(dt);
    if (animating) this.frame(this.avatar.heightM);
    const damping = this.controls.update();

    this.renderer.render(this.scene, this.camera);
    this.quality.frame(now);

    if (animating || damping) this.requestRender();
    else this.lastTime = 0; // idle: 0% GPU until the next interaction
  };

  dispose() {
    cancelAnimationFrame(this.frameId);
    this.unsubs.forEach((u) => u());
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.avatar.dispose();
    this.renderer.dispose();
  }
}
