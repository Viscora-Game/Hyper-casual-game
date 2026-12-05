/**
 * Mutfak sahnesi: oda (duvar kâğıdı, perde, zemin), derin hazneli buzdolabı,
 * önde tezgâh ve üstünde taşınma kolisi. Bölge/hücre konumları buradan gelir.
 * Birim: metre. Bir hücre = CELL (0.3 m); buzdolabı iç genişliği 4 hücre.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { ZoneId, SortingBoard } from '../mechanics/sorting/board';
import { CELL, makeFurniture } from './models';

// ---------------------------------------------------------------- ölçüler
const T = 0.06; // duvar kalınlığı
const FW = 4 * CELL + 2 * T; // gövde genişliği
const FH = 1.95;
const FD = 0.72;
const FX = -0.12; // gövde merkezi x
const FZ = -0.55; // gövde merkezi z
const FY0 = 0.08; // ayak payı
const SHELF_Y = [0.6, 1.02, 1.44].map((y) => FY0 + y);
const SHELF_TOP = 0.013;
const ROW_Z = FZ + 0.06;
const DOOR_W = 0.55;
const DOOR_ANGLE = -62;
const DOOR_BIN_Y = [0.52, -0.05, -0.62]; // üstten alta (kapak merkezine göre)
/** Bölmede iki eşya varken merkezden yana kayma (m). */
const DOOR_PAIR_DX = 0.105;
/** Kapak bölmesi ikili kullanılırken eşyaların küçülme oranı. */
export const DOOR_PAIR_SCALE = 0.78;

export const COUNTER = { z: 1.85, top: 0.5 };
/** Koli tabanı (eşyaların durduğu yüzey) ve iç genişliği. */
export const BOX = { x: 0, z: COUNTER.z + 0.08, floor: COUNTER.top + 0.03, innerW: 1.3 };

const ROW_BASE: Record<Exclude<ZoneId, 'drinks'>, number> = {
  dairy: SHELF_Y[2] + SHELF_TOP,
  ready: SHELF_Y[1] + SHELF_TOP,
  meat: SHELF_Y[0] + SHELF_TOP,
  produce: FY0 + T * 1.5 + 0.004,
};

const mat = (color: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}

/** Tekrarlanabilir sözde rastgele (0–1): dokular her açılışta aynı görünsün. */
function rnd(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** İnce yatay damar/çizgi gürültüsü. */
function grain(c: CanvasRenderingContext2D, w: number, h: number, color: string, gap: number, seed: number): void {
  c.fillStyle = color;
  for (let y = 0; y < h; y += gap) c.fillRect(0, y + rnd(y + seed) * gap, w, 1 + rnd(y + seed + 1) * 1.5);
}

/** Kraft karton: zemin rengi, benekler, oluk çizgileri ve aşınmış kenarlar. */
function kraft(c: CanvasRenderingContext2D, w: number, h: number, base: string): void {
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  // Oluklu mukavvanın hafif dikey çizgileri
  for (let x = 0; x < w; x += 14) {
    c.fillStyle = 'rgba(90,55,25,0.06)';
    c.fillRect(x, 0, 5, h);
  }
  // Lif benekleri
  for (let i = 0; i < (w * h) / 700; i++) {
    c.fillStyle = rnd(i) > 0.5 ? 'rgba(80,45,15,0.18)' : 'rgba(255,235,200,0.2)';
    c.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 1 + rnd(i + 3) * 2, 1 + rnd(i + 4) * 2);
  }
  // Kenar aşınması
  const e = c.createLinearGradient(0, 0, 0, h);
  e.addColorStop(0, 'rgba(70,40,15,0.22)');
  e.addColorStop(0.12, 'rgba(0,0,0,0)');
  e.addColorStop(0.88, 'rgba(0,0,0,0)');
  e.addColorStop(1, 'rgba(70,40,15,0.22)');
  c.fillStyle = e;
  c.fillRect(0, 0, w, h);
}

/** Koli yüzü dokusu; print=true ise taşıma işaretleri (yukarı oklar, "kırılır" bardağı) basılı. */
function kraftTex(w: number, h: number, print: boolean): THREE.Texture {
  return canvasTex(w, h, (c) => {
    kraft(c, w, h, '#C99A62');
    if (!print) return;
    const ink = 'rgba(45,40,40,0.72)';
    c.strokeStyle = ink;
    c.fillStyle = ink;
    c.lineWidth = h * 0.06;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const u = h * 0.5; // işaret boyu
    // Sol: iki yukarı ok (bu taraf yukarı)
    for (const k of [0, 1]) {
      const x = w * 0.1 + k * u * 0.7;
      c.beginPath();
      c.moveTo(x, h * 0.78);
      c.lineTo(x, h * 0.3);
      c.moveTo(x - u * 0.22, h * 0.48);
      c.lineTo(x, h * 0.26);
      c.lineTo(x + u * 0.22, h * 0.48);
      c.stroke();
    }
    // Sağ: kırılır bardak işareti
    const gx = w * 0.88;
    c.beginPath();
    c.moveTo(gx - u * 0.28, h * 0.24);
    c.lineTo(gx + u * 0.28, h * 0.24);
    c.lineTo(gx + u * 0.16, h * 0.52);
    c.lineTo(gx - u * 0.16, h * 0.52);
    c.closePath();
    c.moveTo(gx, h * 0.52);
    c.lineTo(gx, h * 0.74);
    c.moveTo(gx - u * 0.18, h * 0.76);
    c.lineTo(gx + u * 0.18, h * 0.76);
    c.stroke();
  });
}

export class Kitchen {
  readonly root = new THREE.Group();
  private door = new THREE.Group();
  private markers = new THREE.Group();
  private highlight: THREE.Mesh;
  private capacity: Record<ZoneId, number> = { drinks: 0, dairy: 0, ready: 0, meat: 0, produce: 0 };
  private ready?: Promise<void>;

  constructor() {
    this.highlight = new THREE.Mesh(
      new RoundedBoxGeometry(CELL - 0.02, 0.3, 0.28, 3, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xb5d36a, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    this.highlight.visible = false;
    this.highlight.renderOrder = 10;
    this.root.add(this.highlight, this.markers);
  }

  /** Sahneyi bir kez kurar (sonraki çağrılar aynı sözü döndürür). */
  build(): Promise<void> {
    return (this.ready ??= this.buildAll());
  }

  private add(m: THREE.Object3D): THREE.Object3D {
    this.root.add(m);
    return m;
  }

  private rbox(w: number, h: number, d: number, r: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = this.root) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  private async buildAll(): Promise<void> {
    this.lights();
    this.room();
    this.fridge();
    this.counter();
    // Dekor: dosyalar küçük; biri yüklenemezse sahne yine çalışır.
    await Promise.all([
      makeFurniture('kitchenCabinetUpperDouble', 1.1, new THREE.Vector3(1.45, 2.0, -0.85)).then((o) => this.add(o)),
      makeFurniture('pottedPlant', 0.5, new THREE.Vector3(1.55, 0, -0.65)).then((o) => this.add(o)),
      makeFurniture('plantSmall2', 0.24, new THREE.Vector3(-0.95, COUNTER.top, COUNTER.z - 0.25)).then((o) => this.add(o)),
    ]).catch((e) => console.warn('Dekor yüklenemedi', e));
  }

  private lights(): void {
    this.add(new THREE.HemisphereLight(0xfff3e2, 0xc9a07a, 1.6));
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.2);
    sun.position.set(-3, 5, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3.5, bottom: -1.5 });
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0006;
    this.add(sun);
    const fill = new THREE.DirectionalLight(0xe8f0ff, 0.5);
    fill.position.set(4, 2, 3);
    this.add(fill);
    const lamp = new THREE.PointLight(0xfff4dc, 1.3, 2.5, 1.5);
    lamp.position.set(FX, FY0 + FH - 0.2, FZ);
    this.add(lamp);
  }

  private room(): void {
    const wallpaper = canvasTex(256, 256, (c) => {
      c.fillStyle = '#F6DCC4';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#F0CDB0';
      for (let x = 0; x < 256; x += 64) c.fillRect(x, 0, 30, 256);
      c.fillStyle = '#E7B796';
      for (let x = 47; x < 256; x += 64)
        for (let y = 16; y < 256; y += 64) {
          c.beginPath();
          c.arc(x, y, 4, 0, Math.PI * 2);
          c.fill();
        }
    }, 9, 5);
    const planks = canvasTex(512, 512, (c) => {
      const tones = ['#B9825A', '#C48C61', '#AE7750', '#C79469'];
      for (let i = 0; i < 8; i++) {
        c.fillStyle = tones[i % tones.length];
        c.fillRect(0, i * 64, 512, 64);
        c.fillStyle = 'rgba(60,35,20,0.35)';
        c.fillRect(0, i * 64, 512, 3);
        c.fillRect((i * 197) % 512, i * 64, 3, 64);
      }
    }, 3, 3);
    const wainscot = canvasTex(128, 128, (c) => {
      c.fillStyle = '#D9725A';
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = 'rgba(0,0,0,0.12)';
      c.fillRect(0, 0, 6, 128);
      c.fillRect(64, 0, 6, 128);
    }, 16, 1);

    const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), mat(0xffffff, { map: wallpaper, roughness: 0.9 }));
    wall.position.set(0, 3, -1.1);
    wall.receiveShadow = true;
    this.add(wall);
    const wains = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.9), mat(0xffffff, { map: wainscot, roughness: 0.8 }));
    wains.position.set(0, 0.45, -1.08);
    wains.receiveShadow = true;
    this.add(wains);
    this.rbox(14, 0.06, 0.08, 0.02, mat(0xf7efe3), 0, 0.92, -1.05);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), mat(0xffffff, { map: planks, roughness: 0.75 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 3);
    floor.receiveShadow = true;
    this.add(floor);

    // Pencere + perde
    const winX = -1.75;
    this.rbox(1.0, 1.1, 0.06, 0.03, mat(0xf7efe3), winX, 2.6, -1.06);
    const sky = canvasTex(64, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#9CCBE0');
      g.addColorStop(1, '#D8EEF2');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 256);
    });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.96), new THREE.MeshBasicMaterial({ map: sky }));
    glass.position.set(winX, 2.6, -1.02);
    this.add(glass);
    this.rbox(0.04, 0.96, 0.04, 0.01, mat(0xf7efe3), winX, 2.6, -1.0);
    this.rbox(0.86, 0.04, 0.04, 0.01, mat(0xf7efe3), winX, 2.6, -1.0);
    const curtain = mat(0xe0a93b, { roughness: 0.95 });
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.35, 12), curtain);
        m.position.set(winX + side * (0.5 + i * 0.075), 2.55, -0.95);
        m.castShadow = true;
        this.add(m);
      }
    this.rbox(1.5, 0.05, 0.05, 0.02, mat(0x7a5a40), winX, 3.25, -0.92);

    // Duvar saati
    const clock = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 40), mat(0x2d3a4a));
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 40), mat(0xfbf7ef));
    rim.rotation.x = face.rotation.x = Math.PI / 2;
    clock.add(rim, face);
    this.rbox(0.022, 0.14, 0.02, 0.008, mat(0x3b2a20), 0, 0.06, 0.04, clock);
    this.rbox(0.1, 0.022, 0.02, 0.008, mat(0x3b2a20), 0.045, 0, 0.04, clock);
    clock.position.set(0.95, 2.6, -1.04);
    this.add(clock);
  }

  private fridge(): void {
    const shell = mat(0x86c5b6, { roughness: 0.35 });
    const inner = mat(0xf4f8f7, { roughness: 0.5 });
    const innerSide = mat(0xdde9e8, { roughness: 0.5 });
    const glassM = new THREE.MeshStandardMaterial({ color: 0xcfeef0, transparent: true, opacity: 0.45, roughness: 0.1 });

    this.rbox(FW, FH, T, 0.02, shell, FX, FY0 + FH / 2, FZ - FD / 2);
    this.rbox(T, FH, FD, 0.03, shell, FX - FW / 2 + T / 2, FY0 + FH / 2, FZ);
    this.rbox(T, FH, FD, 0.03, shell, FX + FW / 2 - T / 2, FY0 + FH / 2, FZ);
    this.rbox(FW, T * 1.5, FD, 0.03, shell, FX, FY0 + FH - T * 0.75, FZ);
    this.rbox(FW, T * 1.5, FD, 0.03, shell, FX, FY0 + T * 0.75, FZ);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(FW - 2 * T, FH - 3 * T), inner);
    back.position.set(FX, FY0 + FH / 2, FZ - FD / 2 + T / 2 + 0.002);
    back.receiveShadow = true;
    this.add(back);
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(FD - T, FH - 3 * T), innerSide);
      p.rotation.y = (-s * Math.PI) / 2;
      p.position.set(FX + s * (FW / 2 - T - 0.002), FY0 + FH / 2, FZ + T / 2);
      p.receiveShadow = true;
      this.add(p);
    }
    for (const y of SHELF_Y) {
      this.rbox(FW - 2 * T - 0.01, 0.025, FD - T - 0.02, 0.01, glassM, FX, y, FZ + T / 2);
      this.rbox(FW - 2 * T - 0.01, 0.03, 0.025, 0.01, mat(0xffffff, { roughness: 0.2 }), FX, y, FZ + FD / 2 - 0.02);
    }
    // Sebzelik: alçak, yarı saydam ön yüz (içindekiler görünsün)
    this.rbox(FW - 2 * T - 0.04, 0.16, 0.03, 0.02,
      new THREE.MeshStandardMaterial({ color: 0xd9eff0, transparent: true, opacity: 0.6, roughness: 0.2 }),
      FX, FY0 + T * 1.5 + 0.08, FZ + FD / 2 - 0.04);
    for (const dx of [-0.5, 0.5]) this.rbox(0.12, 0.08, 0.12, 0.02, mat(0x3b2a20), FX + dx * FW, 0.04, FZ + 0.2);

    // Açık kapak
    const d = this.door;
    const doorShell = new THREE.Mesh(new RoundedBoxGeometry(DOOR_W, FH, 0.12, 4, 0.04), shell);
    doorShell.position.set(DOOR_W / 2, 0, 0);
    doorShell.castShadow = true;
    d.add(doorShell);
    const doorInner = new THREE.Mesh(new RoundedBoxGeometry(DOOR_W - 0.1, FH - 0.12, 0.03, 4, 0.03), inner);
    doorInner.position.set(DOOR_W / 2, 0, 0.065);
    d.add(doorInner);
    const binM = new THREE.MeshStandardMaterial({ color: 0xd4f0ee, transparent: true, opacity: 0.7, roughness: 0.15 });
    for (const y of DOOR_BIN_Y) {
      const bin = new THREE.Mesh(new RoundedBoxGeometry(DOOR_W - 0.12, 0.12, 0.2, 3, 0.02), binM);
      bin.position.set(DOOR_W / 2, y - 0.18, 0.17);
      d.add(bin);
    }
    d.position.set(FX + FW / 2 + 0.02, FY0 + FH / 2, FZ + FD / 2);
    d.rotation.y = THREE.MathUtils.degToRad(DOOR_ANGLE);
    this.add(d);
    d.updateMatrixWorld(true);
  }

  private counter(): void {
    const { z, top } = COUNTER;
    // Tezgâh: ahşap üst tabla, panelli dolap kapakları, pirinç kulplar
    const cabFront = canvasTex(512, 256, (c) => {
      c.fillStyle = '#D2654C';
      c.fillRect(0, 0, 512, 256);
      // Kapak paneli: içe gömük çerçeve (üstte gölge, altta ışık)
      c.fillStyle = 'rgba(0,0,0,0.13)';
      c.fillRect(46, 40, 420, 10);
      c.fillRect(46, 40, 10, 176);
      c.fillStyle = 'rgba(255,240,220,0.18)';
      c.fillRect(46, 206, 420, 10);
      c.fillRect(456, 40, 10, 176);
      grain(c, 512, 256, 'rgba(120,40,20,0.06)', 7, 60);
    });
    const cabBody = canvasTex(256, 128, (c) => {
      c.fillStyle = '#C8553D';
      c.fillRect(0, 0, 256, 128);
      grain(c, 256, 128, 'rgba(90,30,15,0.07)', 3, 40);
    });
    const wood = canvasTex(1024, 256, (c) => {
      c.fillStyle = '#D6A26E';
      c.fillRect(0, 0, 1024, 256);
      // Ahşap damarı: uzun, hafif dalgalı çizgiler
      for (let i = 0; i < 46; i++) {
        const y = rnd(i) * 256;
        c.strokeStyle = i % 3 ? 'rgba(140,85,45,0.16)' : 'rgba(255,235,200,0.22)';
        c.lineWidth = 1 + rnd(i + 99) * 3;
        c.beginPath();
        c.moveTo(0, y);
        for (let x = 0; x <= 1024; x += 64) c.lineTo(x, y + Math.sin(x / 140 + i) * 5);
        c.stroke();
      }
      // Birkaç budak
      for (let k = 0; k < 3; k++) {
        const x = 150 + k * 330 + rnd(k + 7) * 80;
        const y = 60 + rnd(k + 3) * 140;
        for (let r = 4; r < 26; r += 5) {
          c.strokeStyle = 'rgba(120,70,35,0.18)';
          c.lineWidth = 2;
          c.beginPath();
          c.ellipse(x, y, r * 2.2, r * 0.7, 0, 0, Math.PI * 2);
          c.stroke();
        }
      }
    });
    this.rbox(3.4, top - 0.06, 0.8, 0.03, mat(0xffffff, { map: cabBody, roughness: 0.6 }), 0, (top - 0.06) / 2, z);
    this.rbox(3.5, 0.07, 0.88, 0.02, mat(0xffffff, { map: wood, roughness: 0.45 }), 0, top - 0.03, z);
    const brass = mat(0xe2b35c, { metalness: 0.55, roughness: 0.3 });
    for (const x of [-1.05, 0, 1.05]) {
      this.rbox(0.98, 0.38, 0.02, 0.02, mat(0xffffff, { map: cabFront, roughness: 0.55 }), x, 0.26, z + 0.41);
      this.rbox(0.2, 0.03, 0.035, 0.014, brass, x, 0.42, z + 0.43);
    }

    // Taşınma kolisi: oluklu mukavva dokusu, kenarlarda aşınma, iç tabanda yumuşak gölge
    const W = BOX.innerW + 0.06;
    const D = 0.5;
    const Hh = 0.12;
    const y0 = COUNTER.top;
    const side = (w: number, h: number, print: boolean) =>
      mat(0xffffff, { map: kraftTex(Math.round(256 * Math.min(8, w / h)), 256, print), roughness: 0.92 });
    const floorTex = canvasTex(1024, 384, (c) => {
      kraft(c, 1024, 384, '#B68550');
      // Kenarlara doğru koyulaşan iç gölge: eşyalar tabana "otursun"
      const v = c.createRadialGradient(512, 192, 120, 512, 192, 620);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(60,30,10,0.38)');
      c.fillStyle = v;
      c.fillRect(0, 0, 1024, 384);
    });
    this.rbox(W, 0.03, D, 0.01, mat(0xffffff, { map: floorTex, roughness: 0.95 }), BOX.x, y0 + 0.015, BOX.z);
    this.rbox(W, Hh, 0.03, 0.01, side(W, Hh, false), BOX.x, y0 + Hh / 2, BOX.z - D / 2);
    this.rbox(W, Hh * 0.7, 0.03, 0.01, side(W, Hh * 0.7, true), BOX.x, y0 + Hh * 0.35, BOX.z + D / 2);
    this.rbox(0.03, Hh, D, 0.01, side(D, Hh, false), BOX.x - W / 2, y0 + Hh / 2, BOX.z);
    this.rbox(0.03, Hh, D, 0.01, side(D, Hh, false), BOX.x + W / 2, y0 + Hh / 2, BOX.z);
    // Yan kapaklar dışa açık (arkadaki buzdolabını kapatmasın); katlanma çizgisi koyu
    const flapTex = canvasTex(256, 512, (c) => {
      kraft(c, 256, 512, '#C99A62');
      c.fillStyle = 'rgba(90,55,25,0.35)';
      c.fillRect(0, 0, 10, 512);
    });
    for (const s of [-1, 1]) {
      const flap = this.rbox(0.16, 0.02, D, 0.008, mat(0xffffff, { map: flapTex, roughness: 0.92 }), BOX.x + s * (W / 2 + 0.07), y0 + Hh + 0.03, BOX.z);
      flap.rotation.z = s * -0.5;
    }
    // Koli bandı: hafif parlak, yarı saydam, ince çizgili
    const tapeTex = canvasTex(64, 256, (c) => {
      c.fillStyle = '#E9D7AE';
      c.fillRect(0, 0, 64, 256);
      for (let y = 0; y < 256; y += 6) {
        c.fillStyle = 'rgba(255,255,255,0.18)';
        c.fillRect(0, y, 64, 2);
      }
      c.fillStyle = 'rgba(150,110,60,0.25)';
      c.fillRect(0, 0, 4, 256);
      c.fillRect(60, 0, 4, 256);
    });
    const tape = mat(0xffffff, { map: tapeTex, roughness: 0.25, transparent: true, opacity: 0.92 });
    this.rbox(0.14, Hh * 0.7 + 0.004, 0.034, 0.005, tape, BOX.x, y0 + Hh * 0.35, BOX.z + D / 2);
  }

  // ---------------------------------------------------------------- bölgeler

  /** Bölümün kapasitelerini uygular ve açık hücreleri rafta hafifçe işaretler. */
  setCapacity(board: SortingBoard): void {
    this.markers.clear();
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.4 });
    for (const zone of Object.keys(this.capacity) as ZoneId[]) {
      this.capacity[zone] = board.capacity(zone);
      for (let i = 0; i < this.capacity[zone]; i++) {
        const p = this.slotBase(zone, i, 1);
        const w = zone === 'drinks' && this.capacity.drinks > 3 ? DOOR_PAIR_DX * 2 - 0.03 : CELL - 0.035;
        const mk = new THREE.Mesh(new RoundedBoxGeometry(w, 0.006, zone === 'drinks' ? 0.16 : 0.26, 2, 0.003), m);
        mk.position.copy(p).add(new THREE.Vector3(0, 0.004, 0));
        if (zone === 'drinks') mk.rotation.y = this.door.rotation.y;
        mk.receiveShadow = true;
        this.markers.add(mk);
      }
    }
  }

  /** Bölümde kullanılmayan (kapasitesi 0) rafın tam dolu düzenindeki yeri: süs eşyaları için. */
  decorBase(zone: ZoneId, start: number, width: number): THREE.Vector3 {
    if (zone === 'drinks') {
      const y = DOOR_BIN_Y[start] - 0.18 - 0.06;
      return this.door.localToWorld(new THREE.Vector3(DOOR_W / 2, y, 0.17));
    }
    const x0 = FX - (3 * CELL) / 2;
    return new THREE.Vector3(x0 + (start + (width - 1) / 2) * CELL, ROW_BASE[zone], ROW_Z);
  }

  /** Eşyanın tabanının ortası (dünya). width hücre sayısıdır. */
  slotBase(zone: ZoneId, start: number, width: number): THREE.Vector3 {
    if (zone === 'drinks') {
      // 3'e kadar: her bölmede bir eşya (ortada). Daha fazlası: bölme başına iki (yan yana).
      const paired = this.capacity.drinks > 3;
      const bin = paired ? Math.floor(start / 2) : start;
      const x = DOOR_W / 2 + (paired ? (start % 2 === 0 ? -1 : 1) * DOOR_PAIR_DX : 0);
      const y = DOOR_BIN_Y[bin] - 0.18 - 0.06;
      return this.door.localToWorld(new THREE.Vector3(x, y, 0.17));
    }
    const n = this.capacity[zone];
    const x0 = FX - ((n - 1) * CELL) / 2;
    const x = x0 + (start + (width - 1) / 2) * CELL;
    return new THREE.Vector3(x, ROW_BASE[zone], ROW_Z);
  }

  /** Kapak rafındaki eşyalar kapakla aynı açıda durur. */
  slotRotation(zone: ZoneId): number {
    return zone === 'drinks' ? this.door.rotation.y * 0.5 : 0;
  }

  /** Etiketin duracağı nokta: satırın solu (dolap dışı) ya da kapağın tepesi. */
  tagAnchor(zone: ZoneId): THREE.Vector3 {
    if (zone === 'drinks') return this.door.localToWorld(new THREE.Vector3(DOOR_W / 2, FH / 2 - 0.16, 0.1));
    return new THREE.Vector3(FX - FW / 2 - 0.02, ROW_BASE[zone] + 0.14, FZ + FD / 2);
  }

  showHighlight(target: { zone: ZoneId; start: number } | null, width: number): void {
    if (!target) {
      this.highlight.visible = false;
      return;
    }
    const p = this.slotBase(target.zone, target.start, width);
    this.highlight.visible = true;
    this.highlight.scale.set(width, 1, 1);
    this.highlight.position.copy(p).add(new THREE.Vector3(0, 0.15, 0));
    this.highlight.rotation.y = this.slotRotation(target.zone);
  }
}
