import Phaser from 'phaser';
import * as THREE from 'three';
import { COLOR, CSS, STROKE, STROKE_THIN, TEXT } from '../theme';
import { t } from '../services/i18n';
import { save } from '../services/save';
import { feedback } from '../services/feedback';
import { ads } from '../services/ads';
import { ALL_LEVELS } from '../data/stages';
import { ITEMS, iconTextureKey, type ItemId } from '../art/items';
import { ZoneBadge, ZONE_COLOR } from '../ui/ZoneBadge';
import { SortingBoard, starsFor, COINS_PER_STAR, ZONE_ORDER, type Placement, type ZoneId } from '../mechanics/sorting/board';
import { Stage3D } from '../three/stage';
import { Kitchen, BOX, COUNTER, DOOR_PAIR_SCALE } from '../three/kitchen';
import { CELL, makeItem, preloadItems } from '../three/models';
import { makeCharacter, preloadCharacters } from '../three/characters';
import { IconButton, drawBackIcon } from '../ui/IconButton';
import { PaperButton } from '../ui/PaperButton';
import { ResultPanel } from '../ui/ResultPanel';
import { goTo, fadeIn } from './transition';

interface ItemObj {
  uid: number;
  id: ItemId;
  width: 1 | 2;
  mesh: THREE.Group;
  height: number;
  placed: Placement | null;
}

/** Bölge etiketlerinde gösterilen "doğru eşya" ipucu. */
/** Bölümde kullanılmayan rafları dolduran süs eşyaları (raf genişliği 4 hücre, kapak 3 bölme). */
const DECOR: Record<ZoneId, ItemId[]> = {
  drinks: ['milk', 'juice', 'cola'],
  dairy: ['cheese', 'eggs', 'yogurt'],
  ready: ['pot', 'salad', 'sandwich'],
  meat: ['chicken', 'sausage', 'steak'],
  produce: ['apple', 'carrot', 'tomato', 'lettuce'],
};

const ZONE_ICON: Record<ZoneId, ItemId> = {
  drinks: 'milk',
  dairy: 'cheese',
  ready: 'pot',
  meat: 'fish',
  produce: 'carrot',
};

/** Sürüklerken eşya parmağın biraz üstünde durur, böylece parmak eşyayı kapatmaz. */
const LIFT = 110;
/** Sürüklenen eşyanın gezdiği dikey düzlem: buzdolabının ve açık kapağın önü. */
const DRAG_Z = 0.55;
const TRAY_GAP = 0.05;
/** Anne-babanın durduğu çizgi: buzdolabı ile tezgâh arası. */
const PARENTS_Z = 0.45;
/** Sonuç anında kameranın alçalma miktarı (m). */
const RESULT_CAM_DROP = 0.36;
/** Tezgâh kameraya yakın: eşyalar orada biraz küçük durur ki buzdolabındakilerle aynı boyda algılansın. */
const TRAY_SCALE = 0.78;

/** Mutfak sahnesi bir kez kurulur, bölümler arasında yeniden kullanılır. */
let kitchen: Kitchen | undefined;
let kitchenScene: THREE.Scene | undefined;

const CAMERA_POS = new THREE.Vector3(0, 2.55, 5.3);
const CAMERA_LOOK = new THREE.Vector3(0, 0.95, 0);

export class LevelScene extends Phaser.Scene {
  private stage!: Stage3D;
  private group = new THREE.Group();
  private board!: SortingBoard;
  private items: ItemObj[] = [];
  private levelIndex = 0;
  private status!: Phaser.GameObjects.Text;
  private statusY = 0;
  private trayTopY = 0;
  private coinText!: Phaser.GameObjects.Text;
  private doneButton?: PaperButton;
  private hand?: Phaser.GameObjects.Container;
  private handChain?: Phaser.Tweens.TweenChain;
  private finished = false;
  private badges = new Map<ZoneId, ZoneBadge>();
  private dragging?: { item: ItemObj; from: Placement | null; target: Placement | null };
  /** Sürüklenen eşyanın adı (eşyanın üstünde küçük etiket). */
  private nameTag?: Phaser.GameObjects.Container;

  constructor() {
    super('Level');
  }

  create(): void {
    const { width: W } = this.scale;
    fadeIn(this);
    this.items = [];
    this.finished = false;
    this.doneButton = undefined;
    this.hand = undefined;
    this.dragging = undefined;
    this.levelIndex = save.get().progress.levelIndex;

    new IconButton(this, 120, 150, drawBackIcon, () => goTo(this, 'Menu'));
    this.drawCoins(W - 160, 150);

    const level = ALL_LEVELS[this.levelIndex];
    if (!level?.fridge) {
      this.add.rectangle(0, 0, W, this.scale.height, COLOR.paper).setOrigin(0).setDepth(-1);
      this.showAllDone();
      return;
    }

    // Başlık: duvar kâğıdının üstünde okunaklı kalsın diye kart üstünde
    const title = this.add.graphics();
    title.fillStyle(COLOR.ink, 0.18).fillRoundedRect(W / 2 - 190, 92 + 8, 380, 112, 40);
    title.fillStyle(COLOR.card, 1).fillRoundedRect(W / 2 - 190, 92, 380, 112, 40);
    this.add.text(W / 2, 122, t('level.label', { n: this.levelIndex + 1 }), TEXT.small).setOrigin(0.5);
    this.add.text(W / 2, 166, t('storage.fridge'), TEXT.heading).setOrigin(0.5);

    this.setupStage();
    void this.loadLevel(level.fridge.capacity, level.fridge.items);
  }

  // ---------------------------------------------------------------- 3D sahne

  private setupStage(): void {
    this.stage = Stage3D.get();
    if (!kitchen) {
      kitchen = new Kitchen();
      kitchenScene = new THREE.Scene();
      kitchenScene.background = new THREE.Color(0xf3dcc4);
      kitchenScene.add(kitchen.root);
      if (import.meta.env.DEV) (window as unknown as { __kitchen: Kitchen }).__kitchen = kitchen;
    }
    this.stage.bind(this, kitchenScene!);
    this.stage.camera.position.copy(CAMERA_POS);
    this.stage.camera.lookAt(CAMERA_LOOK);
    this.stage.camera.updateMatrixWorld();

    this.group = new THREE.Group();
    kitchenScene!.add(this.group);
    this.events.once('shutdown', () => {
      kitchen?.showHighlight(null, 1);
      kitchenScene?.remove(this.group);
    });
  }

  private async loadLevel(capacity: Partial<Record<ZoneId, number>>, ids: ItemId[]): Promise<void> {
    const decor = ZONE_ORDER.filter((z) => !capacity[z]).flatMap((z) => DECOR[z]);
    await Promise.all([kitchen!.build(), preloadItems([...ids, ...decor])]);
    void preloadCharacters(['mom', 'dad']);
    if (!this.sys.isActive()) return;

    this.board = new SortingBoard(capacity);
    kitchen!.setCapacity(this.board);
    await this.fillUnusedShelves();
    if (!this.sys.isActive()) return;

    for (const [uid, id] of ids.entries()) {
      const def = ITEMS[id];
      const mesh = await makeItem(id, def.width);
      if (!this.sys.isActive()) return;
      mesh.visible = false;
      this.group.add(mesh);
      this.items.push({ uid, id, width: def.width, mesh, height: mesh.userData.height as number, placed: null });
    }

    const W = this.scale.width;
    this.statusY = this.stage.toScreen(new THREE.Vector3(0, COUNTER.top * 0.5, COUNTER.z + 0.45)).y;
    this.trayTopY = this.stage.toScreen(new THREE.Vector3(0, COUNTER.top + 0.3, BOX.z)).y;
    this.status = this.add
      .text(W / 2, this.statusY, '', { ...TEXT.small, color: CSS.card, fontStyle: '700' })
      .setOrigin(0.5)
      .setDepth(6);

    this.drawTags();
    this.layoutTray(false);
    this.updateStatus();
    this.setupInput();

    if (this.levelIndex === 0) this.time.delayedCall(700, () => this.showHand());
  }

  /**
   * Bu bölümde kullanılmayan raflar boş durmasın: o rafa ait eşyalarla dolu gelir.
   * Bunlar yalnızca süstür; dokunulamaz, sayılmaz.
   */
  private async fillUnusedShelves(): Promise<void> {
    for (const zone of ZONE_ORDER) {
      if (this.board.capacity(zone) > 0) continue;
      let start = 0;
      for (const id of DECOR[zone]) {
        const w = ITEMS[id].width;
        const m = await makeItem(id, w);
        m.position.copy(kitchen!.decorBase(zone, start, w));
        m.rotation.y = kitchen!.slotRotation(zone);
        this.group.add(m);
        start += zone === 'drinks' ? 1 : w;
      }
    }
  }

  /** Her açık bölgenin yanında renkli rozet: içine ne gireceğini gösteren ikon + rafa bakan ok. */
  private drawTags(): void {
    this.badges.clear();
    let k = 0;
    for (const zone of ZONE_ORDER) {
      if (this.board.capacity(zone) === 0) continue;
      const p = this.stage.toScreen(kitchen!.tagAnchor(zone));
      const drinks = zone === 'drinks';
      const r = drinks ? 52 : 60;
      const x = drinks ? p.x : Math.max(r + 8, p.x - 14);
      const badge = new ZoneBadge(this, x, drinks ? p.y - 10 : p.y, iconTextureKey(ZONE_ICON[zone]), ZONE_COLOR[zone], drinks ? 'down' : 'right', r);
      badge.setDepth(4);
      badge.popIn(250 + k++ * 70);
      this.badges.set(zone, badge);
    }
  }

  // ---------------------------------------------------------------- dokunma

  private setupInput(): void {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.finished || this.dragging || over.length > 0) return;
      const item = this.pick(p.x, p.y);
      if (!item) return;
      this.hideHand();
      const from = item.placed;
      if (from) {
        this.board.remove(item.uid);
        item.placed = null;
      }
      this.tweens.killTweensOf([item.mesh.position, item.mesh.scale, item.mesh.rotation]);
      this.tweens.add({ targets: item.mesh.scale, x: 1.08, y: 1.08, z: 1.08, duration: 90 });
      this.dragging = { item, from, target: null };
      this.showNameTag(item);
      this.moveDragged(p.x, p.y, true);
      feedback.haptic(8);
    });

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.dragging && !this.finished) this.moveDragged(p.x, p.y, false);
    });

    const release = (p: Phaser.Input.Pointer) => {
      const d = this.dragging;
      if (!d || this.finished) return;
      this.dragging = undefined;
      this.hideNameTag();
      kitchen!.showHighlight(null, 1);
      if (d.target) {
        this.placeItem(d.item, d.target);
      } else if (d.from && p.y - LIFT < this.trayTopY - 40) {
        // Geçersiz yere bırakıldı: eski yerine döner.
        this.placeItem(d.item, d.from, false);
        feedback.haptic([8, 40, 8]);
      } else if (d.from) {
        feedback.haptic(8);
      }
      this.layoutTray(true);
      this.updateStatus();
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
  }

  /** Dokunulan eşya: önce ışın, sonra ekranda en yakın eşya (küçük eşyalar kolay tutulsun). */
  private pick(x: number, y: number): ItemObj | undefined {
    const visible = this.items.filter((i) => i.mesh.visible);
    const hits = this.stage.ray(x, y).intersectObjects(visible.map((i) => i.mesh), true);
    if (hits.length) {
      let o: THREE.Object3D | null = hits[0].object;
      while (o) {
        const found = visible.find((i) => i.mesh === o);
        if (found) return found;
        o = o.parent;
      }
    }
    let best: { it: ItemObj; d: number } | undefined;
    for (const it of visible) {
      const c = this.stage.toScreen(it.mesh.position.clone().add(new THREE.Vector3(0, it.height / 2, 0)));
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < 90 && (!best || d < best.d)) best = { it, d };
    }
    return best?.it;
  }

  private moveDragged(px: number, py: number, first: boolean): void {
    const d = this.dragging!;
    const p = this.stage.onPlaneZ(px, py - LIFT, DRAG_Z);
    if (!p) return;
    p.y -= d.item.height / 2;
    if (first) {
      this.tweens.add({ targets: d.item.mesh.position, x: p.x, y: p.y, z: p.z, duration: 90, ease: 'Cubic.easeOut' });
    } else {
      this.tweens.killTweensOf(d.item.mesh.position);
      d.item.mesh.position.copy(p);
    }
    d.item.mesh.rotation.y = 0;
    this.placeNameTag(d.item, p);
    d.target = this.findDrop(px, py - LIFT, d.item.width);
    kitchen!.showHighlight(d.target, d.item.width);
    for (const [z, b] of this.badges) b.setFocus(z === d.target?.zone);
  }

  private showNameTag(item: ItemObj): void {
    this.nameTag?.destroy();
    const label = this.add.text(0, -2, t(`items.${item.id}`), { ...TEXT.body, fontSize: '50px', fontStyle: '700' }).setOrigin(0.5);
    const w = label.width + 56;
    const h = 90;
    const g = this.add.graphics();
    g.fillStyle(COLOR.ink, 0.2).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, h / 2);
    g.fillStyle(COLOR.card, 1).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    // Alttaki küçük üçgen: etiketin hangi eşyaya ait olduğunu gösterir
    g.fillTriangle(-14, h / 2 - 2, 14, h / 2 - 2, 0, h / 2 + 14);
    this.nameTag = this.add.container(0, 0, [g, label]).setDepth(40).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: this.nameTag, scale: 1, alpha: 1, duration: 140, ease: 'Back.easeOut' });
  }

  /** Etiketi eşyanın tepesine yerleştirir; ekran kenarından taşmasın. */
  private placeNameTag(item: ItemObj, at: THREE.Vector3): void {
    const tag = this.nameTag;
    if (!tag) return;
    const top = this.stage.toScreen(at.clone().add(new THREE.Vector3(0, item.height + 0.04, 0)));
    const half = (tag.getBounds().width || 200) / 2;
    tag.setPosition(Phaser.Math.Clamp(top.x, half + 16, this.scale.width - half - 16), top.y - 56);
  }

  private hideNameTag(): void {
    const tag = this.nameTag;
    this.nameTag = undefined;
    if (!tag) return;
    this.tweens.add({ targets: tag, alpha: 0, scale: 0.8, duration: 120, onComplete: () => tag.destroy() });
  }

  /** Bırakma noktasına (ekran) en yakın uygun yer; yoksa null. */
  private findDrop(x: number, y: number, width: number): Placement | null {
    let best: (Placement & { d: number }) | null = null;
    for (const zone of ZONE_ORDER) {
      for (let start = 0; start + width <= this.board.capacity(zone); start++) {
        if (!this.board.fits(zone, start, width)) continue;
        const base = kitchen!.slotBase(zone, start, width);
        const c = this.stage.toScreen(base.clone().add(new THREE.Vector3(0, 0.15, 0)));
        const cell = Math.abs(this.stage.toScreen(base.clone().add(new THREE.Vector3(CELL, 0, 0))).x - this.stage.toScreen(base).x);
        const dx = Math.abs(c.x - x);
        const dy = Math.abs(c.y - y);
        if (dx > cell * (0.5 * width + 0.3) || dy > cell * 0.8) continue;
        const dist = dx * dx + dy * dy;
        if (!best || dist < best.d) best = { zone, start, d: dist };
      }
    }
    return best ? { zone: best.zone, start: best.start } : null;
  }

  private placeItem(item: ItemObj, target: Placement, celebrate = true): void {
    this.board.place(item.uid, target.zone, target.start, item.width);
    item.placed = target;
    const to = kitchen!.slotBase(target.zone, target.start, item.width);
    const m = item.mesh;
    this.tweens.add({ targets: m.position, x: to.x, y: to.y, z: to.z, duration: 160, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: m.rotation, y: kitchen!.slotRotation(target.zone), duration: 160 });
    // Kapak bölmesi ikili kullanılıyorsa eşyalar biraz küçülür (yan yana sığsın).
    const k = target.zone === 'drinks' && this.board.capacity('drinks') > 3 ? DOOR_PAIR_SCALE : 1;
    this.tweens.add({
      targets: m.scale,
      x: { from: 1.12 * k, to: k },
      y: { from: 0.88 * k, to: k },
      z: { from: 1.12 * k, to: k },
      delay: 150,
      duration: 240,
      ease: 'Back.easeOut',
    });
    if (celebrate) {
      feedback.haptic(12);
      feedback.sfx(this, 'sfx_place');
    }
  }

  // ---------------------------------------------------------------- tezgâh (bekleyen eşyalar)

  /** Yerleşmemiş eşyaları sırayla tezgâha dizer; sığmayanlar sırada bekler. */
  private layoutTray(animate: boolean): void {
    const waiting = this.items.filter((i) => !i.placed);
    const shown: ItemObj[] = [];
    let total = 0;
    for (const it of waiting) {
      const w = CELL * it.width * TRAY_SCALE;
      const next = total + (shown.length ? TRAY_GAP : 0) + w;
      if (next > BOX.innerW - 0.06) break;
      shown.push(it);
      total = next;
    }

    let x = BOX.x - total / 2;
    for (const it of waiting) {
      if (this.dragging?.item === it) continue;
      if (!shown.includes(it)) {
        it.mesh.visible = false;
        continue;
      }
      const w = CELL * it.width * TRAY_SCALE;
      const tx = x + w / 2;
      x += w + TRAY_GAP;
      const m = it.mesh;
      const appearing = !m.visible;
      m.visible = true;
      if (!animate || appearing) {
        m.position.set(tx, BOX.floor, BOX.z);
        m.rotation.y = 0;
        if (animate) {
          m.scale.setScalar(0.01);
          this.tweens.add({ targets: m.scale, x: TRAY_SCALE, y: TRAY_SCALE, z: TRAY_SCALE, duration: 260, ease: 'Back.easeOut' });
        } else {
          m.scale.setScalar(TRAY_SCALE);
        }
      } else {
        this.tweens.add({ targets: m.position, x: tx, y: BOX.floor, z: BOX.z, duration: 220, ease: 'Cubic.easeOut' });
        this.tweens.add({ targets: m.rotation, y: 0, duration: 220 });
        this.tweens.add({ targets: m.scale, x: TRAY_SCALE, y: TRAY_SCALE, z: TRAY_SCALE, duration: 220 });
      }
    }
  }

  private updateStatus(): void {
    const left = this.items.filter((i) => !i.placed).length;
    if (left > 0) {
      this.status.setText(
        this.levelIndex === 0 && this.board.placedCount === 0 ? t('level.hint') : t('level.itemsLeft', { n: left }),
      );
      this.doneButton?.destroy();
      this.doneButton = undefined;
      return;
    }
    this.status.setText('');
    if (this.doneButton) return;
    const y = this.stage.toScreen(new THREE.Vector3(0, COUNTER.top + 0.15, BOX.z)).y;
    this.doneButton = new PaperButton(this, this.scale.width / 2, y, t('level.done'), {
      fill: COLOR.olive,
      pulse: true,
      onClick: () => this.finish(),
    });
    this.doneButton.setDepth(30).setScale(0);
    this.tweens.add({ targets: this.doneButton, scale: 1, duration: 260, ease: 'Back.easeOut' });
  }

  // ---------------------------------------------------------------- bitiş

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    const btn = this.doneButton;
    if (btn) {
      btn.disableInteractive();
      this.tweens.killTweensOf(btn);
      this.tweens.add({ targets: btn, scale: 0, duration: 180, ease: 'Back.easeIn', onComplete: () => btn.destroy() });
      this.doneButton = undefined;
    }

    const wrong = this.items.filter((i) => i.placed && ITEMS[i.id].zone !== i.placed.zone);
    const right = this.items.filter((i) => !wrong.includes(i));

    // Doğrular sırayla zıplar, yanlışlar sallanıp işaretlenir.
    right.forEach((it, k) => {
      this.tweens.add({
        targets: it.mesh.position,
        y: it.mesh.position.y + 0.06,
        duration: 140,
        yoyo: true,
        delay: k * 60,
        ease: 'Sine.easeOut',
      });
    });
    const wrongDelay = right.length * 60 + 150;
    wrong.forEach((it) => {
      this.time.delayedCall(wrongDelay, () => {
        this.tweens.add({
          targets: it.mesh.rotation,
          z: { from: -0.14, to: 0.14 },
          duration: 70,
          yoyo: true,
          repeat: 3,
          onComplete: () => it.mesh.rotation.set(0, it.mesh.rotation.y, 0),
        });
        this.markWrong(it);
        feedback.haptic([10, 50, 10]);
      });
    });

    const stars = starsFor(wrong.length);
    const levelId = ALL_LEVELS[this.levelIndex].id;
    const prevBest = save.get().progress.stars[levelId] ?? 0;
    const coins = Math.max(0, stars - prevBest) * COINS_PER_STAR;
    save.update((d) => {
      d.progress.stars[levelId] = Math.max(prevBest, stars);
      d.progress.coins += coins;
      if (prevBest === 0) d.progress.levelsCompleted += 1;
    });
    this.coinText.setText(String(save.get().progress.coins));

    // Anne-baba eve gelir, mutfağa yürür ve sonuca göre tepki verir; ardından kart açılır.
    this.time.delayedCall(wrongDelay + (wrong.length ? 500 : 150), () => void this.parentsArrive(stars));
    this.time.delayedCall(wrongDelay + (wrong.length ? 700 : 300) + 1500, () => {
      new ResultPanel(this, {
        stars,
        coins,
        faces: false,
        onNext: () => this.next(),
        onRetry: () => goTo(this, 'Level'),
      });
    });
  }

  private async parentsArrive(stars: 1 | 2 | 3): Promise<void> {
    const [mom, dad] = await Promise.all([makeCharacter('mom'), makeCharacter('dad')]);
    if (!this.sys.isActive()) return;
    const cast = [
      { c: mom, x: -0.4, delay: 0 },
      { c: dad, x: 0.3, delay: 260 },
    ];
    const off = this.stage.onTick((dt) => cast.forEach(({ c }) => c.update(dt)));
    this.events.once('shutdown', off);
    // Kamera hafifçe alçalır: sonuç kartı açıldığında anne-babanın yüzü kartın üstünde kalsın.
    // Raf rozetleri işini bitirdi, solarak çekilir.
    const cam = { d: 0 };
    this.tweens.add({
      targets: cam,
      d: RESULT_CAM_DROP,
      duration: 1300,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        this.stage.camera.position.set(CAMERA_POS.x, CAMERA_POS.y - cam.d, CAMERA_POS.z);
        this.stage.camera.lookAt(CAMERA_LOOK.x, CAMERA_LOOK.y - cam.d, CAMERA_LOOK.z);
        this.stage.camera.updateMatrixWorld();
      },
    });
    this.tweens.add({ targets: [...this.badges.values()], alpha: 0, duration: 300 });
    for (const { c, x, delay } of cast) {
      c.root.position.set(2.3, 0, PARENTS_Z);
      c.root.rotation.y = -Math.PI / 2;
      this.group.add(c.root);
      c.play('walk');
      this.tweens.add({
        targets: c.root.position,
        x,
        delay,
        duration: 1150,
        ease: 'Sine.easeOut',
        onComplete: () => {
          this.tweens.add({ targets: c.root.rotation, y: 0, duration: 220 });
          if (stars === 3) c.play('emote-yes');
          else if (stars === 2) c.play('emote-yes', { once: true, then: 'idle', speed: 0.8 });
          else c.play('emote-no');
        },
      });
    }
  }

  private markWrong(it: ItemObj): void {
    const g = this.add.graphics().setDepth(50);
    // İşaret eşyaya bağlı kalır (kamera sonuç anında hareket ediyor).
    const anchor = new THREE.Vector3((CELL * it.width) / 2 - 0.04, it.height, 0);
    const follow = () => {
      const p = this.stage.toScreen(it.mesh.position.clone().add(anchor));
      g.setPosition(p.x, p.y);
    };
    follow();
    const off = this.stage.onTick(follow);
    this.events.once('shutdown', off);
    g.fillStyle(COLOR.terracotta, 1).fillCircle(0, 0, 26);
    g.lineStyle(STROKE_THIN, COLOR.card, 1).strokeCircle(0, 0, 26);
    g.lineStyle(STROKE, COLOR.card, 1);
    g.lineBetween(-9, -9, 9, 9);
    g.lineBetween(9, -9, -9, 9);
    g.setScale(0);
    this.tweens.add({ targets: g, scale: 1, duration: 200, ease: 'Back.easeOut' });
  }

  private async next(): Promise<void> {
    save.update((d) => {
      if (d.progress.levelIndex === this.levelIndex) d.progress.levelIndex = this.levelIndex + 1;
    });
    await ads.maybeShowInterstitial('level_end', save.get().progress.levelsCompleted);
    goTo(this, 'Level');
  }

  // ---------------------------------------------------------------- yardımcılar

  private drawCoins(x: number, y: number): void {
    const g = this.add.graphics();
    g.fillStyle(COLOR.ink, 0.18).fillRoundedRect(x - 110, y - 40 + 6, 220, 80, 40);
    g.fillStyle(COLOR.card, 1).fillRoundedRect(x - 110, y - 40, 220, 80, 40);
    g.fillStyle(COLOR.mustard, 1).fillCircle(x - 66, y, 26);
    g.lineStyle(3, COLOR.ink, 0.5).strokeCircle(x - 66, y, 13);
    this.coinText = this.add
      .text(x + 20, y - 2, String(save.get().progress.coins), { ...TEXT.body, fontStyle: '700' })
      .setOrigin(0.5);
  }

  /** İlk bölümde: ilk eşyayı doğru yerine taşıyan hayalet parmak. Oyuncu dokununca kaybolur. */
  private showHand(): void {
    if (this.finished || this.board.placedCount > 0) return;
    const item = this.items.find((i) => !i.placed && i.mesh.visible);
    if (!item) return;
    const zone = ITEMS[item.id].zone;
    let start = -1;
    for (let s = 0; s + item.width <= this.board.capacity(zone); s++) {
      if (this.board.fits(zone, s, item.width)) {
        start = s;
        break;
      }
    }
    if (start < 0) return;
    const half = new THREE.Vector3(0, item.height / 2, 0);
    const from = this.stage.toScreen(item.mesh.position.clone().add(half));
    const to = this.stage.toScreen(kitchen!.slotBase(zone, start, item.width).add(half));

    const g = this.add.graphics();
    g.fillStyle(COLOR.ink, 0.25).fillCircle(4, 8, 40);
    g.fillStyle(COLOR.card, 1).fillCircle(0, 0, 40);
    g.lineStyle(STROKE, COLOR.ink, 1).strokeCircle(0, 0, 40);
    g.fillStyle(COLOR.terracotta, 1).fillCircle(0, 0, 14);
    const hand = this.add.container(from.x + 30, from.y + 30, [g]).setDepth(200).setAlpha(0);
    this.hand = hand;

    this.handChain = this.tweens.chain({
      targets: hand,
      loop: -1,
      loopDelay: 500,
      tweens: [
        { x: from.x + 30, y: from.y + 30, alpha: 1, scale: 1, duration: 300 },
        { scale: 0.82, duration: 160 },
        { x: to.x + 30, y: to.y + 30, duration: 900, ease: 'Sine.easeInOut' },
        { scale: 1, duration: 160 },
        { alpha: 0, duration: 260 },
      ],
    });
  }

  private hideHand(): void {
    if (!this.hand) return;
    this.handChain?.stop();
    this.handChain = undefined;
    this.hand.destroy();
    this.hand = undefined;
  }

  private showAllDone(): void {
    const { width: W, height: H } = this.scale;
    this.add.text(W / 2, H * 0.4, t('level.allDone'), { ...TEXT.heading, align: 'center', wordWrap: { width: W - 160 } }).setOrigin(0.5);
    this.add.text(W / 2, H * 0.4 + 110, t('level.moreSoon'), { ...TEXT.body, color: CSS.inkSoft }).setOrigin(0.5);
    new PaperButton(this, W / 2, H * 0.72, t('level.toMenu'), { onClick: () => goTo(this, 'Menu') });
  }
}
