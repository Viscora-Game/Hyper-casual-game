/**
 * Görsel üretim aracı (yalnızca geliştirme): CC0 3D modelleri (Kenney) tek ışık
 * ve tek kamera açısıyla saydam PNG'ye çevirir, public/assets/ altına kaydeder.
 *
 * Kullanım: `npm run dev` → http://localhost:5173/tools/render/
 * Yeni eşya: aşağıdaki JOBS listesine ekle, sayfayı yenile.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

interface Part {
  model: string; // tools/models/ altındaki .glb yolu
  pos?: [number, number, number];
  rotY?: number; // derece
  rotZ?: number;
  scale?: number;
}

interface Job {
  name: string; // public/assets/ altındaki çıktı yolu (uzantısız)
  parts: Part[];
  /** Çıktı oranı: 1 = kare, 2.17 = iki hücrelik eşya. */
  aspect?: number;
  /** Kameranın yukarıdan bakış açısı (derece). */
  elevation?: number;
  yaw?: number;
  size?: number; // çıktı yüksekliği (px)
  padding?: number; // kenar boşluğu oranı
}

import { ITEM_MODELS } from '../../src/three/models';
import { ALL_ITEM_IDS } from '../../src/art/items';

/** Etiket/arayüz ikonları: kare, yakın kadraj; modeller oyundakiyle aynı listeden gelir. */
const ICON_ROT: Record<string, number> = { fish: 35, chicken: -40, eggs: 0, cake: -20, pot: -15, ham: -40, ribs: -30 };
const ONLY = new URLSearchParams(location.search).get('only')?.split(',');
const JOBS: Job[] = ALL_ITEM_IDS.filter((id) => !ONLY || ONLY.includes(id)).map((id) => ({
  name: `icons/${id}`,
  parts: ITEM_MODELS[id].map((p) => ({
    model: `food/${p.model}.glb`,
    pos: p.pos,
    rotY: id in ICON_ROT ? ICON_ROT[id] : p.rotY,
    rotZ: p.rotZ,
  })),
  aspect: 1,
  size: 256,
  padding: 0.03,
  elevation: 28,
}));

// Aday modelleri denemek için: ?models=glass,soda → public/assets/tmp/ altına (git'e girmez).
const TRY = new URLSearchParams(location.search).get('models')?.split(',');
if (TRY) {
  JOBS.length = 0;
  for (const m of TRY) JOBS.push({ name: `tmp/${m}`, parts: [{ model: `food/${m}.glb` }], aspect: 1, size: 256, padding: 0.03, elevation: 28 });
}

const statusEl = document.getElementById('status')!;
const grid = document.getElementById('grid')!;

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x000000, 0);

const loader = new GLTFLoader();
const cache = new Map<string, THREE.Group>();

async function loadModel(path: string): Promise<THREE.Object3D> {
  if (!cache.has(path)) {
    const gltf = await loader.loadAsync(`/tools/models/${path}`);
    cache.set(path, gltf.scene);
  }
  return cache.get(path)!.clone(true);
}

/** Herkese aynı "stüdyo": sıcak gökyüzü/zemin ışığı + önden-soldan yumuşak ana ışık. */
function studio(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xd9c2a0, 1.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-2, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe2c4, 0.9);
  rim.position.set(3, 2, -4);
  scene.add(rim);
}

async function renderJob(job: Job): Promise<string> {
  const scene = new THREE.Scene();
  studio(scene);
  const group = new THREE.Group();
  for (const p of job.parts) {
    const m = await loadModel(p.model);
    if (p.pos) m.position.set(...p.pos);
    if (p.rotY) m.rotation.y = THREE.MathUtils.degToRad(p.rotY);
    if (p.rotZ) m.rotation.z = THREE.MathUtils.degToRad(p.rotZ);
    if (p.scale) m.scale.setScalar(p.scale);
    group.add(m);
  }
  scene.add(group);

  const aspect = job.aspect ?? 1;
  const H = job.size ?? 512;
  const W = Math.round(H * aspect);
  renderer.setSize(W, H, false);

  // Ortografik kamera: ölçü bozulmadan, oyun "sprite"ı gibi düz bir görünüm.
  const el = THREE.MathUtils.degToRad(job.elevation ?? 24);
  const yaw = THREE.MathUtils.degToRad(job.yaw ?? 0);
  const box = new THREE.Box3().setFromObject(group);
  const center = box.getCenter(new THREE.Vector3());
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  cam.position.copy(center).addScaledVector(dir, 10);
  cam.lookAt(center);
  cam.updateMatrixWorld();

  // Kutunun 8 köşesini kamera uzayına çevirip çerçeveyi sığdır.
  const inv = cam.matrixWorldInverse;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) {
        const v = new THREE.Vector3(x, y, z).applyMatrix4(inv);
        minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
        minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
      }
  const pad = 1 + (job.padding ?? 0.08) * 2;
  let w = (maxX - minX) * pad;
  let h = (maxY - minY) * pad;
  if (w / h > aspect) h = w / aspect;
  else w = h * aspect;
  const cx = (minX + maxX) / 2;
  // Eşya alt kenara otursun: rafta "duruyor" görünsün.
  const bottom = minY - (maxY - minY) * (pad - 1) * 0.5;
  cam.left = cx - w / 2;
  cam.right = cx + w / 2;
  cam.bottom = bottom;
  cam.top = bottom + h;
  cam.updateProjectionMatrix();

  renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/png');
}

async function save(name: string, dataUrl: string): Promise<void> {
  const res = await fetch('/__render/save', {
    method: 'POST',
    body: JSON.stringify({ name: `${name}.png`, dataUrl }),
  });
  const out = await res.json();
  if (!out.ok) throw new Error(out.error);
}

async function main(): Promise<void> {
  let done = 0;
  for (const job of JOBS) {
    statusEl.textContent = `Üretiliyor: ${job.name} (${done + 1}/${JOBS.length})`;
    try {
      const url = await renderJob(job);
      await save(job.name, url);
      const fig = document.createElement('figure');
      fig.innerHTML = `<img src="${url}" alt=""><figcaption>${job.name}</figcaption>`;
      grid.appendChild(fig);
      done++;
    } catch (e) {
      console.error(job.name, e);
      const fig = document.createElement('figure');
      fig.innerHTML = `<figcaption style="color:#C8553D">${job.name}: ${String(e)}</figcaption>`;
      grid.appendChild(fig);
    }
  }
  statusEl.textContent = `Bitti: ${done}/${JOBS.length} görsel public/assets/ altına kaydedildi.`;
  (window as unknown as { __renderDone: boolean }).__renderDone = true;
}

void main();
