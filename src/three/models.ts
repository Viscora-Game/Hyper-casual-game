/**
 * Kenney (CC0) modelleri: yükleme, önbellek ve eşyaların oyundaki ölçüye getirilmesi.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import type { ItemId } from '../art/items';

const BASE = 'assets/models/';

/** Bir hücrenin dünya genişliği (m). Buzdolabı iç genişliği = 4 hücre. */
export const CELL = 0.3;
/** Eşyaların raf arasına sığması için en fazla yüksekliği. */
export const ITEM_MAX_H = 0.32;
const ITEM_MAX_D = 0.3;

export interface Part {
  model: string;
  pos?: [number, number, number];
  rotY?: number;
  /** Yatırmak için (derece), ör. muz. */
  rotZ?: number;
}

/** Hangi eşya hangi model(ler)den oluşur; açılar üstten bakan kameraya göre seçildi. */
export const ITEM_MODELS: Record<ItemId, Part[]> = {
  milk: [{ model: 'carton', rotY: -25 }],
  juice: [{ model: 'carton-small', rotY: -25 }],
  water: [{ model: 'soda-can', rotY: -20 }],
  cheese: [{ model: 'cheese', rotY: -30 }],
  yogurt: [{ model: 'can-small' }],
  eggs: [-0.21, -0.07, 0.07, 0.21].map((x) => ({ model: 'egg', pos: [x, 0, 0] as [number, number, number] })),
  chicken: [{ model: 'turkey', rotY: -70 }],
  fish: [{ model: 'fish', rotY: 90 }],
  lettuce: [{ model: 'cabbage' }],
  carrot: [{ model: 'carrot', rotY: 35 }],
  apple: [{ model: 'apple', rotY: -20 }],
  tomato: [{ model: 'tomato' }],
  pot: [{ model: 'pot-stew' }],
  cake: [{ model: 'cake' }],
  cola: [{ model: 'soda-bottle', rotY: -20 }],
  pudding: [{ model: 'pudding' }],
  cream: [{ model: 'whipped-cream', rotY: -20 }],
  pizza: [{ model: 'pizza-box', rotY: -10 }],
  pie: [{ model: 'pie' }],
  sandwich: [{ model: 'sandwich', rotY: -20 }],
  salad: [{ model: 'salad' }],
  soup: [{ model: 'bowl-soup' }],
  ham: [{ model: 'whole-ham', rotY: -70 }],
  ribs: [{ model: 'meat-ribs', rotY: 0 }],
  sausage: [{ model: 'sausage', rotY: 0 }],
  steak: [{ model: 'meat-raw', rotY: -20 }],
  banana: [{ model: 'banana', rotY: 20, rotZ: 90 }],
  orange: [{ model: 'orange' }],
  pear: [{ model: 'pear', rotY: -20 }],
  grapes: [{ model: 'grapes' }],
  broccoli: [{ model: 'broccoli' }],
  onion: [{ model: 'onion' }],
  eggplant: [{ model: 'eggplant', rotY: 30 }],
  pepper: [{ model: 'paprika', rotY: -20 }],
  corn: [{ model: 'corn', rotY: 30 }],
};

const gltf = new GLTFLoader();
const foodCache = new Map<string, Promise<THREE.Object3D>>();

function loadFood(name: string): Promise<THREE.Object3D> {
  if (!foodCache.has(name)) {
    foodCache.set(
      name,
      gltf.loadAsync(`${BASE}food/${name}.glb`).then((g) => {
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
  return foodCache.get(name)!.then((o) => o.clone(true));
}

/** Tüm eşya modellerini önceden indirir (bölüm açılışında takılma olmasın). */
export function preloadItems(ids: Iterable<ItemId>): Promise<unknown> {
  const names = new Set<string>();
  for (const id of ids) for (const p of ITEM_MODELS[id]) names.add(p.model);
  return Promise.all([...names].map(loadFood));
}

/**
 * Eşya modeli: (0,0,0) noktası tabanın ortasıdır; boyu hücre genişliğine
 * ve raf yüksekliğine sığacak şekilde ölçeklenir.
 */
export async function makeItem(id: ItemId, width: 1 | 2): Promise<THREE.Group> {
  const inner = new THREE.Group();
  for (const p of ITEM_MODELS[id]) {
    const m = await loadFood(p.model);
    if (p.pos) m.position.set(...p.pos);
    if (p.rotY) m.rotation.y = THREE.MathUtils.degToRad(p.rotY);
    if (p.rotZ) m.rotation.z = THREE.MathUtils.degToRad(p.rotZ);
    inner.add(m);
  }
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const maxW = CELL * width - 0.04;
  const s = Math.min(maxW / size.x, ITEM_MAX_H / size.y, ITEM_MAX_D / size.z);
  inner.scale.setScalar(s);
  const b2 = new THREE.Box3().setFromObject(inner);
  const c = b2.getCenter(new THREE.Vector3());
  inner.position.set(-c.x, -b2.min.y, -c.z);
  const outer = new THREE.Group();
  outer.add(inner);
  outer.userData.height = b2.max.y - b2.min.y;
  return outer;
}

const furnCache = new Map<string, Promise<THREE.Object3D>>();

/** Mobilya (OBJ/MTL): genişliğe göre ölçeklenir, tabanı y'ye oturur. */
export async function makeFurniture(
  name: string,
  width: number,
  at: THREE.Vector3,
  rotY = 0,
  tint?: (hex: number) => number,
): Promise<THREE.Object3D> {
  if (!furnCache.has(name)) {
    const base = `${BASE}furniture/`;
    furnCache.set(
      name,
      new MTLLoader()
        .setPath(base)
        .loadAsync(`${name}.mtl`)
        .then((mtl) => {
          mtl.preload();
          return new OBJLoader().setMaterials(mtl).setPath(base).loadAsync(`${name}.obj`);
        }),
    );
  }
  const o = (await furnCache.get(name)!).clone(true);
  o.rotation.y = THREE.MathUtils.degToRad(rotY);
  const b = new THREE.Box3().setFromObject(o);
  o.scale.setScalar(width / (b.max.x - b.min.x));
  const b2 = new THREE.Box3().setFromObject(o);
  const c = b2.getCenter(new THREE.Vector3());
  o.position.set(at.x - c.x, at.y - b2.min.y, at.z - c.z);
  o.traverse((m) => {
    const mesh = m as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // Phong → Standard: sahnenin geri kalanıyla aynı ışık modeli
    const conv = (pm: THREE.Material) => {
      const hex = (pm as THREE.MeshPhongMaterial).color.getHex();
      return new THREE.MeshStandardMaterial({ color: tint ? tint(hex) : hex, roughness: 0.7 });
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(conv) : conv(mesh.material);
  });
  return o;
}
