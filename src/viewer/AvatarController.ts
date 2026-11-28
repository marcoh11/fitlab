// SPDX-FileCopyrightText: 2026 Marco Huanca
// SPDX-License-Identifier: AGPL-3.0-or-later
import {
  Group,
  MeshStandardMaterial,
  Vector3,
  type Object3D,
  type SkinnedMesh,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Avatar, Gender } from '../stores/outfit';
import { bodyUrl } from './assets';
import { MORPH_AXES, targetShape, type ShapeState } from './shape';


interface Body {
  scene: Object3D;
  mesh: SkinnedMesh;
  dict: Record<string, number>;
  /** Vertex at the top of the head, used to measure height. */
  topIndex: number;
}

const tmp = new Vector3();

export class AvatarController {
  /** Uniform scale lives here so the exact height can be set after morphs. */
  readonly root = new Group();
  readonly material = new MeshStandardMaterial({ color: 0xf2f0ec, roughness: 0.65 });

  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private cache = new Map<Gender, Promise<Body>>();
  private active?: Body;
  private gender?: Gender;
  private current: ShapeState;
  private target: ShapeState;
  private heightRange = { neutral: 1.7, up: 0.2, down: 0.2 };

  constructor(avatar: Avatar, private onLoaded: () => void) {
    this.current = targetShape(avatar);
    this.target = { ...this.current };
    this.setAvatar(avatar);
  }

  private load(g: Gender): Promise<Body> {
    let p = this.cache.get(g);
    if (!p) {
      p = this.loader.loadAsync(bodyUrl(g)).then((gltf) => {
        let mesh!: SkinnedMesh;
        gltf.scene.traverse((o) => {
          if ((o as SkinnedMesh).isSkinnedMesh) mesh = o as SkinnedMesh;
        });
        mesh.material = this.material;
        mesh.frustumCulled = false; // morphs change the bounds
        const pos = mesh.geometry.getAttribute('position');
        let topIndex = 0;
        for (let i = 1; i < pos.count; i++) if (pos.getY(i) > pos.getY(topIndex)) topIndex = i;
        return { scene: gltf.scene, mesh, dict: mesh.morphTargetDictionary!, topIndex };
      });
      this.cache.set(g, p);
    }
    return p;
  }

  /** Starts downloading a body without showing it (e.g. on hover). */
  preload(g: Gender) {
    void this.load(g);
  }

  setAvatar(a: Avatar) {
    this.target = targetShape(a);
    if (a.gender !== this.gender) {
      this.gender = a.gender;
      this.load(a.gender).then((body) => {
        if (this.gender !== a.gender) return; // user switched again meanwhile
        if (this.active) this.root.remove(this.active.scene);
        this.active = body;
        this.root.add(body.scene);
        this.measureHeightRange(body);
        this.apply();
        this.onLoaded();
      });
    }
  }

  get loaded() {
    return !!this.active;
  }

  /** Current animated height in meters. */
  get heightM() {
    return this.current.heightCm / 100;
  }

  /** Advances the lerp. Returns true while still animating. */
  update(dt: number): boolean {
    const t = 1 - Math.exp(-dt * 10);
    let moving = false;
    for (const k of Object.keys(this.target) as (keyof ShapeState)[]) {
      const eps = k === 'heightCm' ? 0.05 : 0.0005;
      const d = this.target[k] - this.current[k];
      if (Math.abs(d) > eps) {
        this.current[k] += d * t;
        moving = true;
      } else {
        this.current[k] = this.target[k];
      }
    }
    if (moving) this.apply();
    return moving;
  }

  private setInfluence(body: Body, name: string, v: number) {
    const i = body.dict[name];
    if (i !== undefined) body.mesh.morphTargetInfluences![i] = v;
  }

  private setAxis(body: Body, axis: string, v: number) {
    this.setInfluence(body, `${axis}_up`, Math.max(v, 0));
    this.setInfluence(body, `${axis}_down`, Math.max(-v, 0));
  }

  /** Height of the top of the head in meters, ignoring the root scale. */
  private rawHeight(body: Body): number {
    body.scene.updateMatrixWorld(true);
    body.mesh.getVertexPosition(body.topIndex, tmp);
    tmp.applyMatrix4(body.mesh.matrixWorld);
    return tmp.y / this.root.scale.y;
  }

  private measureHeightRange(body: Body) {
    this.root.scale.setScalar(1);
    this.root.updateMatrixWorld(true);
    body.mesh.morphTargetInfluences!.fill(0);
    const neutral = this.rawHeight(body);
    this.setInfluence(body, 'height_up', 1);
    const up = this.rawHeight(body) - neutral;
    this.setInfluence(body, 'height_up', 0);
    this.setInfluence(body, 'height_down', 1);
    const down = neutral - this.rawHeight(body);
    this.setInfluence(body, 'height_down', 0);
    this.heightRange = { neutral, up, down };
  }

  private apply() {
    const body = this.active;
    if (!body) return;
    for (const axis of MORPH_AXES) this.setAxis(body, axis, this.current[axis]);

    // Height: the MakeHuman height morph changes proportions realistically
    // (legs grow more than the torso); a uniform scale then hits the exact cm.
    const h = this.heightM;
    const { neutral, up, down } = this.heightRange;
    const v = h >= neutral ? Math.min((h - neutral) / up, 1) : -Math.min((neutral - h) / down, 1);
    this.setAxis(body, 'height', v);
    this.root.scale.setScalar(1);
    this.root.updateMatrixWorld(true);
    this.root.scale.setScalar(h / this.rawHeight(body));
  }

  dispose() {
    for (const p of this.cache.values()) {
      p.then((b) => b.mesh.geometry.dispose());
    }
    this.material.dispose();
  }
}
