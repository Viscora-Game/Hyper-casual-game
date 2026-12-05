/**
 * 3D katman: Phaser tuvalinin ALTINDA duran tek bir three.js tuvali.
 * Phaser saydam çizer; arayüz (düğmeler, yazılar, paneller) üstte kalır,
 * mutfak ve eşyalar burada, gerçek perspektifle çizilir.
 *
 * Koordinatlar: "oyun pikseli" = Phaser'ın 1080 × H mantıksal alanı.
 */
import * as THREE from 'three';
import type Phaser from 'phaser';

/** Yatayda her ekranda görünmesi gereken yarı genişlik açısının tanjantı. */
const MIN_TAN_HALF_H = Math.tan(THREE.MathUtils.degToRad(10.8));
/** Dikeyde en az görünmesi gereken yarı açının tanjantı. */
const MIN_TAN_HALF_V = Math.tan(THREE.MathUtils.degToRad(18));

export class Stage3D {
  private static instance?: Stage3D;

  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(36, 9 / 16, 0.1, 60);
  scene = new THREE.Scene();
  private gameW = 1080;
  private gameH = 1920;
  private phaserCanvas?: HTMLCanvasElement;
  private resizeObs?: ResizeObserver;
  private raycaster = new THREE.Raycaster();

  static get(): Stage3D {
    return (Stage3D.instance ??= new Stage3D());
  }

  private constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const el = this.renderer.domElement;
    el.style.position = 'absolute';
    el.style.zIndex = '0';
    el.style.pointerEvents = 'none';
    el.style.display = 'none';
  }

  /** Phaser tuvalinin altına yerleşir ve onun boyutunu/konumunu izler. */
  attach(phaserCanvas: HTMLCanvasElement, gameW: number, gameH: number): void {
    this.gameW = gameW;
    this.gameH = gameH;
    if (this.phaserCanvas !== phaserCanvas) {
      this.phaserCanvas = phaserCanvas;
      phaserCanvas.style.position = 'relative';
      phaserCanvas.style.zIndex = '1';
      phaserCanvas.parentElement!.insertBefore(this.renderer.domElement, phaserCanvas);
      this.resizeObs?.disconnect();
      this.resizeObs = new ResizeObserver(() => this.sync());
      this.resizeObs.observe(phaserCanvas);
      window.addEventListener('resize', () => this.sync());
    }
    this.renderer.domElement.style.display = 'block';
    this.sync();
  }

  hide(): void {
    this.renderer.domElement.style.display = 'none';
  }

  /** Tuvali Phaser tuvaliyle üst üste getirir; kamera açısını ekran oranına uydurur. */
  sync(): void {
    const pc = this.phaserCanvas;
    if (!pc) return;
    const el = this.renderer.domElement;
    el.style.left = `${pc.offsetLeft}px`;
    el.style.top = `${pc.offsetTop}px`;
    el.style.width = `${pc.clientWidth}px`;
    el.style.height = `${pc.clientHeight}px`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Çözünürlük oyunun mantıksal genişliğini aşmasın (performans).
    const px = Math.min(pc.clientWidth * dpr, this.gameW) / Math.max(1, pc.clientWidth);
    this.renderer.setPixelRatio(px);
    this.renderer.setSize(pc.clientWidth, pc.clientHeight, false);

    const aspect = this.gameW / this.gameH;
    const tanV = Math.max(MIN_TAN_HALF_V, MIN_TAN_HALF_H / aspect);
    this.camera.aspect = aspect;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tanV));
    this.camera.updateProjectionMatrix();
  }

  private clock = new THREE.Clock();
  private tickers = new Set<(dt: number) => void>();

  /** Her karede çağrılır (ör. karakter animasyonları); geri dönen fonksiyon kaydı siler. */
  onTick(fn: (dt: number) => void): () => void {
    this.tickers.add(fn);
    return () => this.tickers.delete(fn);
  }

  render(): void {
    const dt = Math.min(this.clock.getDelta(), 0.1);
    for (const fn of this.tickers) fn(dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Bir Phaser sahnesini bu 3D sahneye bağlar: her karede çizer, sahne kapanınca gizler. */
  bind(phaserScene: { game: { canvas: HTMLCanvasElement }; scale: { width: number; height: number }; events: Phaser.Events.EventEmitter }, scene: THREE.Scene): void {
    this.scene = scene;
    this.attach(phaserScene.game.canvas, phaserScene.scale.width, phaserScene.scale.height);
    const onRender = () => {
      if (this.scene === scene) this.render();
    };
    phaserScene.events.on('postupdate', onRender);
    phaserScene.events.once('shutdown', () => {
      phaserScene.events.off('postupdate', onRender);
      if (this.scene === scene) this.hide();
    });
  }

  /** Dünya noktası → oyun pikseli. */
  toScreen(v: THREE.Vector3): { x: number; y: number } {
    const p = v.clone().project(this.camera);
    return { x: ((p.x + 1) / 2) * this.gameW, y: ((1 - p.y) / 2) * this.gameH };
  }

  /** Oyun pikselinden çıkan ışın. */
  ray(x: number, y: number): THREE.Raycaster {
    const ndc = new THREE.Vector2((x / this.gameW) * 2 - 1, -((y / this.gameH) * 2 - 1));
    this.raycaster.setFromCamera(ndc, this.camera);
    return this.raycaster;
  }

  /** Işının z = sabit düzlemiyle kesişimi. */
  onPlaneZ(x: number, y: number, z: number): THREE.Vector3 | null {
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -z);
    return this.ray(x, y).ray.intersectPlane(plane, new THREE.Vector3());
  }
}
