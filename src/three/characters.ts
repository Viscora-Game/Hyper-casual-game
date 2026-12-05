/**
 * Aile karakterleri — Kenney Mini Characters (CC0), animasyonlu.
 * Anne ve baba çalışan ebeveynler (takım elbise), çocuk oyuncunun kendisi.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

export type CharId = 'mom' | 'dad' | 'kid';
export type Anim = 'idle' | 'walk' | 'sprint' | 'jump' | 'emote-yes' | 'emote-no' | 'holding-both' | 'interact-right' | 'pick-up' | 'sit' | 'walk-carry';

const FILES: Record<CharId, string> = {
  mom: 'character-female-d',
  dad: 'character-male-d',
  kid: 'character-female-b',
};

/** Boylar (m): mutfağa ve kapıya göre; çocuk daha kısa. */
export const CHAR_HEIGHT: Record<CharId, number> = { mom: 0.78, dad: 0.84, kid: 0.62 };

const loader = new GLTFLoader();
const cache = new Map<CharId, Promise<GLTF>>();

export class Character {
  readonly root = new THREE.Group();
  private mixer: THREE.AnimationMixer;
  private actions = new Map<string, THREE.AnimationAction>();
  private current?: THREE.AnimationAction;

  constructor(gltf: GLTF, height: number) {
    const model = cloneSkinned(gltf.scene);
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false; // iskeletli modelde kutu yanlış hesaplanabiliyor
      }
    });
    const box = new THREE.Box3().setFromObject(model);
    model.scale.setScalar(height / (box.max.y - box.min.y));
    this.root.add(model);
    this.mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) this.actions.set(clip.name, this.mixer.clipAction(clip));

    // "walk-carry": bacaklar/gövde yürüyüşten, kollar koli tutma pozundan.
    const walk = gltf.animations.find((c) => c.name === 'walk');
    const hold = gltf.animations.find((c) => c.name === 'holding-both');
    if (walk && hold) {
      const isArm = (t: THREE.KeyframeTrack) => t.name.startsWith('arm-');
      const holdArms = hold.tracks.filter(isArm).map((t) => {
        // Sabit pozu yürüyüş süresince tut (tek kareye indir).
        const c = t.clone();
        const n = c.getValueSize();
        c.times = new Float32Array([0, walk.duration]);
        c.values = new Float32Array([...c.values.slice(0, n), ...c.values.slice(0, n)]);
        return c;
      });
      const tracks = [...walk.tracks.filter((t) => !isArm(t)).map((t) => t.clone()), ...holdArms];
      const clip = new THREE.AnimationClip('walk-carry', walk.duration, tracks);
      this.actions.set('walk-carry', this.mixer.clipAction(clip));
    }
  }

  /** Animasyona yumuşak geçiş. once=true ise bir kez oynar ve son karede kalır. */
  play(name: Anim, opts: { once?: boolean; then?: Anim; fade?: number; speed?: number } = {}): void {
    const next = this.actions.get(name);
    if (!next || next === this.current) return;
    next.reset();
    next.setLoop(opts.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    next.clampWhenFinished = !!opts.once;
    if (opts.once && opts.then) {
      const after = opts.then;
      const onDone = (e: { action: THREE.AnimationAction }) => {
        if (e.action !== next) return;
        this.mixer.removeEventListener('finished', onDone);
        if (this.current === next) this.play(after, { fade: 0.35 });
      };
      this.mixer.addEventListener('finished', onDone);
    }
    next.timeScale = opts.speed ?? 1;
    next.play();
    if (this.current) this.current.crossFadeTo(next, opts.fade ?? 0.2, false);
    this.current = next;
  }

  update(dt: number): void {
    this.mixer.update(dt);
  }
}

export async function makeCharacter(id: CharId): Promise<Character> {
  if (!cache.has(id)) cache.set(id, loader.loadAsync(`assets/models/chars/${FILES[id]}.glb`));
  return new Character(await cache.get(id)!, CHAR_HEIGHT[id]);
}

export function preloadCharacters(ids: CharId[]): Promise<unknown> {
  return Promise.all(ids.map((id) => makeCharacter(id)));
}
