/**
 * Ana ekran sahnesi: ailenin yeni evi, kapıda taşınma kamyoneti, koliler.
 * Modeller: Kenney City Kit Suburban, Car Kit, Furniture Kit, Mini Characters (CC0).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeFurniture } from './models';
import { makeCharacter, type Character } from './characters';

const BASE = 'assets/models/';
const loader = new GLTFLoader();
const cache = new Map<string, Promise<THREE.Object3D>>();

/** GLB yükler; gölgeleri açar. Her çağrı yeni bir kopya döndürür. */
function load(path: string): Promise<THREE.Object3D> {
  if (!cache.has(path)) {
    cache.set(
      path,
      loader.loadAsync(`${BASE}${path}.glb`).then((g) => {
        g.scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            m.castShadow = true;
            m.receiveShadow = true;
          }
        });
        return g.scene;
      }),
    );
  }
  return cache.get(path)!.then((o) => o.clone(true));
}

/** Çatıları yeşil yerine sıcak kiremit renginde gösteren doku (oyunun paletine uyar). */
let warmMap: THREE.Texture | undefined;
function warmRoofs(o: THREE.Object3D): void {
  o.traverse((m) => {
    const mesh = m as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (!mat.map) return;
    if (!warmMap) {
      warmMap = new THREE.TextureLoader().load(`${BASE}street/Textures/colormap-warm.png`);
      warmMap.flipY = mat.map.flipY;
      warmMap.colorSpace = mat.map.colorSpace;
      warmMap.magFilter = mat.map.magFilter;
      warmMap.minFilter = mat.map.minFilter;
    }
    const nm = mat.clone();
    nm.map = warmMap;
    mesh.material = nm;
  });
}

/** Modeli genişliğe göre ölçekler; tabanının ortası `at` noktasına oturur. */
async function place(path: string, width: number, at: THREE.Vector3, rotY = 0): Promise<THREE.Object3D> {
  const o = await load(path);
  o.rotation.y = THREE.MathUtils.degToRad(rotY);
  const b = new THREE.Box3().setFromObject(o);
  o.scale.setScalar(width / (b.max.x - b.min.x));
  const b2 = new THREE.Box3().setFromObject(o);
  const c = b2.getCenter(new THREE.Vector3());
  o.position.set(at.x - c.x, at.y - b2.min.y, at.z - c.z);
  return o;
}

/** Dikey gökyüzü gradyanı (arka plan dokusu). */
function skyTexture(top: string, bottom: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Yumuşak, yuvarlak bulut: birkaç basık küre. */
function makeCloud(scale: number): THREE.Group {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
  const g = new THREE.Group();
  const parts: [number, number, number, number][] = [
    [0, 0, 0, 0.6],
    [0.55, -0.08, 0.05, 0.45],
    [-0.55, -0.1, 0, 0.42],
    [0.2, 0.25, -0.05, 0.42],
  ];
  for (const [x, y, z, r] of parts) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    m.position.set(x, y, z);
    m.scale.y = 0.7;
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

type DadPhase = 'grab' | 'carry' | 'drop' | 'back';
/** Kamyonet arkası (A) ve koli yığını (B). */
const DAD_A = new THREE.Vector3(-0.95, 0, 2.65);
const DAD_B = new THREE.Vector3(-0.05, 0, 2.2);
const DAD_FACE_PILE = THREE.MathUtils.degToRad(-150);
const DAD_SPEED = 0.5;
const PAUSE = 1.4;

/** Y ekseninde hedef açıya yumuşakça döner (en kısa yoldan). */
function turnTowards(o: THREE.Object3D, target: number, dt: number): void {
  let diff = target - o.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  o.rotation.y += diff * Math.min(1, dt * 8);
}

export const STREET_CAMERA = {
  pos: new THREE.Vector3(0.6, 3.1, 10.2),
  look: new THREE.Vector3(0.05, 0.8, 0.6),
};

export class Street extends THREE.Group {
  private chars: Character[] = [];
  private clouds: THREE.Group[] = [];
  private truck?: THREE.Object3D;
  private truckY = 0;
  private time = 0;

  constructor(scene: THREE.Scene) {
    super();
    scene.background = skyTexture('#8fcbe3', '#eef5ee');
    scene.fog = new THREE.Fog(0xeef5ee, 16, 30);

    scene.add(new THREE.HemisphereLight(0xfff6e8, 0x9bb37a, 1.7));
    const sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
    sun.position.set(-4, 7, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -4, near: 1, far: 25 });
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0008;
    scene.add(sun);

    // Çim
    const grass = new THREE.Mesh(
      new THREE.CircleGeometry(30, 48),
      new THREE.MeshStandardMaterial({ color: 0x9cc27a, roughness: 1 }),
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    this.add(grass);

    // Kaldırım ve yol (ön planda)
    const walk = new THREE.Mesh(
      new THREE.BoxGeometry(30, 0.06, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xe9dcc8, roughness: 0.95 }),
    );
    walk.position.set(0, 0.03, 2.6);
    walk.receiveShadow = true;
    this.add(walk);
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(30, 0.02, 3),
      new THREE.MeshStandardMaterial({ color: 0x8f8a86, roughness: 1 }),
    );
    road.position.set(0, 0.01, 4.55);
    road.receiveShadow = true;
    this.add(road);
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf6ecd8, roughness: 1 });
    for (let x = -8; x <= 8; x += 1.6) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.025, 0.1), stripeMat);
      s.position.set(x, 0.02, 4.55);
      this.add(s);
    }

    for (let i = 0; i < 3; i++) {
      const c = makeCloud(0.7 + i * 0.15);
      c.position.set(-4 + i * 4.2, 4.6 + (i % 2) * 0.7, -6 - i);
      this.clouds.push(c);
      this.add(c);
    }
  }

  /** Modelleri yükleyip sahneye yerleştirir. */
  async build(): Promise<void> {
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const parts = await Promise.all([
      place('street/building-type-c', 3.4, v(0.4, 0, -1.2)),
      // Komşular ve arka plan: sokak hissi
      place('street/building-type-g', 3.0, v(-4.4, 0, -2.6)),
      place('street/building-type-k', 3.0, v(4.9, 0, -2.4)),
      place('street/tree-large', 0.95, v(-2.0, 0, -4.4)),
      place('street/tree-large', 1.1, v(2.7, 0, -4.8)),
      place('street/tree-small', 0.8, v(-3.3, 0, -0.6)),
      place('street/tree-large', 0.9, v(3.6, 0, -0.3)),
      place('street/driveway-long', 1.2, v(-1.95, 0.005, 0.9)),
      place('street/path-stones-long', 0.7, v(0.65, 0.005, 1.4)),
      place('street/fence-low', 1.2, v(2.05, 0, 2.0)),
      place('street/fence-low', 1.2, v(3.25, 0, 2.0)),
      place('street/tree-large', 1.0, v(-4.2, 0, -1.4)),
      place('street/tree-small', 0.7, v(2.5, 0, -1.9)),
      place('street/planter', 0.7, v(1.6, 0, 1.9)),
    ]);
    parts.forEach((p) => this.add(p));
    parts.slice(0, 3).forEach(warmRoofs);

    // Koliler: kamyonetle kapı arasında, üst üste
    const box = (name: string, w: number, at: THREE.Vector3, r: number) => makeFurniture(name, w, at, r);
    const boxes = await Promise.all([
      box('cardboardBoxClosed', 0.42, v(-0.3, 0, 1.7), 12),
      box('cardboardBoxClosed', 0.34, v(-0.33, 0.32, 1.67), -8),
      box('cardboardBoxOpen', 0.4, v(-0.75, 0, 2.2), -20),
    ]);
    boxes.forEach((b) => this.add(b));

    // Taşınma kamyoneti (Car Kit gelince); yoksa sahne yine eksiksiz durur.
    try {
      this.truck = await place('cars/delivery', 1.9, v(-1.6, 0, 3.55), 90);
      this.truckY = this.truck.position.y;
      this.add(this.truck);
    } catch {
      /* model yoksa atla */
    }

    // Aile: anne elinde koli, baba kamyonetten indiriyor, çocuk (oyuncu) önde.
    const [mom, dad, kid] = await Promise.all([makeCharacter('mom'), makeCharacter('dad'), makeCharacter('kid')]);
    mom.root.position.set(0.45, 0, 1.65);
    mom.root.rotation.y = THREE.MathUtils.degToRad(-25);
    mom.play('holding-both');
    const carried = await makeFurniture('cardboardBoxClosed', 0.3, v(0, 0, 0), 0);
    carried.position.add(v(0, 0.3, 0.16).divideScalar(1));
    mom.root.add(carried);

    // Baba kamyonetten koli alıp yığına taşır, bırakır, yenisine döner.
    dad.root.position.copy(DAD_A);
    this.dadBox = await makeFurniture('cardboardBoxClosed', 0.3, v(0, 0, 0), 0);
    this.dadBox.position.add(v(0, 0.3, 0.16));
    this.dadBox.visible = false;
    dad.root.add(this.dadBox);
    this.dad = dad;
    this.setDadPhase('grab');

    kid.root.position.set(0.85, 0, 2.4);
    kid.root.rotation.y = THREE.MathUtils.degToRad(-10);
    kid.play('idle');
    this.add(mom.root, dad.root, kid.root);
    this.chars = [mom, dad, kid];
    this.kid = kid;
  }

  private kid?: Character;
  private nextHop = 3;
  private dad?: Character;
  private dadBox?: THREE.Object3D;
  private dadPhase: DadPhase = 'grab';
  private dadT = 0;

  private setDadPhase(p: DadPhase): void {
    const dad = this.dad!;
    this.dadPhase = p;
    this.dadT = 0;
    if (p === 'grab' || p === 'drop') dad.play('pick-up', { once: true, then: p === 'grab' ? 'holding-both' : 'idle', speed: 0.6 });
    else dad.play(p === 'carry' ? 'walk-carry' : 'walk', { speed: 0.9 });
  }

  /** Babanın taşıma döngüsü: al → taşı → bırak → geri dön. */
  private updateDad(dt: number): void {
    const dad = this.dad;
    if (!dad) return;
    this.dadT += dt;
    const root = dad.root;
    const p = this.dadPhase;
    if (p === 'grab' || p === 'drop') {
      // Eğilmenin ortasında koli ele gelir / yere bırakılır.
      if (this.dadT > 0.45) this.dadBox!.visible = p === 'grab';
      turnTowards(root, p === 'grab' ? 0 : DAD_FACE_PILE, dt);
      if (this.dadT > PAUSE) this.setDadPhase(p === 'grab' ? 'carry' : 'back');
      return;
    }
    const to = p === 'carry' ? DAD_B : DAD_A;
    const d = to.clone().sub(root.position);
    const dist = d.length();
    const step = DAD_SPEED * dt;
    turnTowards(root, Math.atan2(d.x, d.z), dt);
    if (dist <= step) {
      root.position.copy(to);
      this.setDadPhase(p === 'carry' ? 'drop' : 'grab');
    } else {
      root.position.addScaledVector(d, step / dist);
    }
  }

  update(dt: number): void {
    this.time += dt;
    for (const c of this.chars) c.update(dt);
    this.updateDad(dt);
    for (const [i, c] of this.clouds.entries()) {
      c.position.x += dt * (0.12 + i * 0.03);
      if (c.position.x > 9) c.position.x = -9;
    }
    // Kamyonet rölantide hafifçe titrer
    if (this.truck) this.truck.position.y = this.truckY + Math.abs(Math.sin(this.time * 9)) * 0.006;
    // Çocuk ara sıra heyecanla zıplar
    if (this.kid && this.time > this.nextHop) {
      this.kid.play('jump', { once: true, then: 'idle' });
      this.nextHop = this.time + 4 + Math.random() * 3;
    }
  }
}
