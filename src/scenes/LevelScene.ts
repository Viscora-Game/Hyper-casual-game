import Phaser from 'phaser';
import { COLOR, CSS, STROKE, STROKE_THIN, TEXT, RADIUS } from '../theme';
import { t } from '../services/i18n';
import { save } from '../services/save';
import { feedback } from '../services/feedback';
import { ads } from '../services/ads';
import { ALL_LEVELS } from '../data/stages';
import { ITEMS, itemTextureKey, type ItemId } from '../art/items';
import { SortingBoard, starsFor, COINS_PER_STAR, type Placement } from '../mechanics/sorting/board';
import { FridgeView, FRIDGE_H, ITEM_1, itemDisplayWidth } from '../mechanics/sorting/fridge';
import { IconButton, drawBackIcon } from '../ui/IconButton';
import { PaperButton } from '../ui/PaperButton';
import { ResultPanel } from '../ui/ResultPanel';
import { goTo, fadeIn } from './transition';

interface ItemObj {
  uid: number;
  id: ItemId;
  width: 1 | 2;
  img: Phaser.GameObjects.Image;
  baseScale: number;
  placed: Placement | null;
}

const TRAY_W = 1000;
const TRAY_H = 250;
const TRAY_GAP = 22;
/** Sürüklerken eşya parmağın biraz üstünde durur, böylece parmak eşyayı kapatmaz. */
const LIFT = 90;

export class LevelScene extends Phaser.Scene {
  private board!: SortingBoard;
  private fridge!: FridgeView;
  private items: ItemObj[] = [];
  private levelIndex = 0;
  private trayY = 0;
  private trayTop = 0;
  private status!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private doneButton?: PaperButton;
  private hand?: Phaser.GameObjects.Container;
  private handChain?: Phaser.Tweens.TweenChain;
  private finished = false;

  constructor() {
    super('Level');
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    fadeIn(this);
    this.items = [];
    this.finished = false;
    this.doneButton = undefined;
    this.hand = undefined;
    this.levelIndex = save.get().progress.levelIndex;

    this.add.rectangle(0, 0, W, H, COLOR.paper).setOrigin(0);
    new IconButton(this, 120, 150, drawBackIcon, () => goTo(this, 'Menu'));
    this.drawCoins(W - 160, 150);

    const level = ALL_LEVELS[this.levelIndex];
    if (!level?.fridge) {
      this.showAllDone();
      return;
    }

    this.add.text(W / 2, 112, t('level.label', { n: this.levelIndex + 1 }), TEXT.small).setOrigin(0.5);
    this.add.text(W / 2, 166, t('storage.fridge'), TEXT.heading).setOrigin(0.5);

    // Dikey yerleşim: fazla yükseklik buzdolabı ile tepsi arasında paylaştırılır.
    const slack = Math.max(0, H - 280 - 60 - (FRIDGE_H + 50 + TRAY_H));
    const top = 280 + slack * 0.25;
    this.trayY = top + FRIDGE_H + 50 + TRAY_H / 2 + slack * 0.55;
    this.trayTop = this.trayY - TRAY_H / 2;

    this.board = new SortingBoard(level.fridge.capacity);
    this.fridge = new FridgeView(this, top, this.board);
    this.drawTray(W);

    this.status = this.add
      .text(W / 2, this.trayTop + 34, '', { ...TEXT.small, color: CSS.inkSoft })
      .setOrigin(0.5)
      .setDepth(6);

    level.fridge.items.forEach((id, uid) => this.createItem(uid, id));
    this.layoutTray(false);
    this.updateStatus();

    if (this.levelIndex === 0) this.time.delayedCall(700, () => this.showHand());
  }

  // ---------------------------------------------------------------- eşyalar

  private createItem(uid: number, id: ItemId): void {
    const def = ITEMS[id];
    const img = this.add.image(0, 0, itemTextureKey(id)).setDepth(20);
    img.setDisplaySize(itemDisplayWidth(def.width), ITEM_1);
    const item: ItemObj = { uid, id, width: def.width, img, baseScale: img.scaleX, placed: null };
    this.items.push(item);

    img.setInteractive({ draggable: true, useHandCursor: true });
    let from: Placement | null = null;

    img.on('dragstart', () => {
      if (this.finished) return;
      this.hideHand();
      from = item.placed;
      if (item.placed) {
        this.board.remove(uid);
        item.placed = null;
      }
      this.tweens.killTweensOf(img);
      img.setDepth(100);
      this.tweens.add({ targets: img, scale: item.baseScale * 1.1, duration: 90 });
      feedback.haptic(8);
    });

    img.on('drag', (p: Phaser.Input.Pointer) => {
      if (this.finished) return;
      img.setPosition(p.x, p.y - LIFT);
      this.fridge.showHighlight(this.fridge.findDrop(img.x, img.y, item.width), item.width);
    });

    img.on('dragend', () => {
      if (this.finished) return;
      this.fridge.showHighlight(null, item.width);
      const target = this.fridge.findDrop(img.x, img.y, item.width);
      if (target) {
        this.placeItem(item, target);
      } else if (from && img.y < this.trayTop - 40) {
        // Geçersiz yere bırakıldı: eski yerine döner.
        this.placeItem(item, from, false);
        feedback.haptic([8, 40, 8]);
      } else {
        img.setDepth(20);
        if (from) feedback.haptic(8);
      }
      from = null;
      this.layoutTray(true);
      this.updateStatus();
    });
  }

  private placeItem(item: ItemObj, target: Placement, celebrate = true): void {
    this.board.place(item.uid, target.zone, target.start, item.width);
    item.placed = target;
    const c = this.fridge.placementCenter(target.zone, target.start, item.width);
    item.img.setDepth(10);
    this.tweens.add({ targets: item.img, x: c.x, y: c.y, duration: 140, ease: 'Cubic.easeOut' });
    this.tweens.add({
      targets: item.img,
      scaleX: { from: item.baseScale * 1.12, to: item.baseScale },
      scaleY: { from: item.baseScale * 0.9, to: item.baseScale },
      duration: 220,
      ease: 'Back.easeOut',
    });
    if (celebrate) {
      feedback.haptic(12);
      feedback.sfx(this, 'sfx_place');
    }
  }

  // ---------------------------------------------------------------- tepsi

  private drawTray(W: number): void {
    const g = this.add.graphics().setDepth(4);
    const x = (W - TRAY_W) / 2;
    g.fillStyle(COLOR.ink, 1).fillRoundedRect(x, this.trayTop + 12, TRAY_W, TRAY_H, RADIUS + 6);
    g.fillStyle(COLOR.sand, 1).fillRoundedRect(x, this.trayTop, TRAY_W, TRAY_H, RADIUS + 6);
    g.lineStyle(STROKE, COLOR.ink, 1).strokeRoundedRect(x, this.trayTop, TRAY_W, TRAY_H, RADIUS + 6);
  }

  /** Yerleşmemiş eşyaları sırayla tepsiye dizer; sığmayanlar sırada bekler. */
  private layoutTray(animate: boolean): void {
    const W = this.scale.width;
    const waiting = this.items.filter((i) => !i.placed);
    const shown: ItemObj[] = [];
    let total = 0;
    for (const it of waiting) {
      const w = itemDisplayWidth(it.width);
      const next = total + (shown.length ? TRAY_GAP : 0) + w;
      if (next > TRAY_W - 80) break;
      shown.push(it);
      total = next;
    }

    let x = W / 2 - total / 2;
    const y = this.trayY + 22;
    for (const it of waiting) {
      if (!shown.includes(it)) {
        it.img.setVisible(false);
        continue;
      }
      const w = itemDisplayWidth(it.width);
      const tx = x + w / 2;
      x += w + TRAY_GAP;
      const wasHidden = !it.img.visible || it.img.x === 0;
      it.img.setVisible(true).setDepth(20);
      if (!animate || wasHidden) {
        it.img.setPosition(tx, y);
        if (animate) {
          it.img.setScale(0);
          this.tweens.add({ targets: it.img, scale: it.baseScale, duration: 240, ease: 'Back.easeOut' });
        } else {
          it.img.setScale(it.baseScale);
        }
      } else {
        this.tweens.add({ targets: it.img, x: tx, y, scale: it.baseScale, duration: 200, ease: 'Cubic.easeOut' });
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
    this.doneButton = new PaperButton(this, this.scale.width / 2, this.trayY, t('level.done'), {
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
    this.doneButton?.disableInteractive();
    this.items.forEach((i) => i.img.disableInteractive());

    const wrong = this.items.filter((i) => i.placed && ITEMS[i.id].zone !== i.placed.zone);
    const right = this.items.filter((i) => !wrong.includes(i));

    // Doğrular sırayla zıplar, yanlışlar sallanıp işaretlenir.
    right.forEach((it, k) => {
      this.tweens.add({
        targets: it.img,
        y: it.img.y - 18,
        duration: 140,
        yoyo: true,
        delay: k * 60,
        ease: 'Sine.easeOut',
      });
    });
    const wrongDelay = right.length * 60 + 150;
    wrong.forEach((it) => {
      this.time.delayedCall(wrongDelay, () => {
        this.tweens.add({ targets: it.img, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => it.img.setAngle(0) });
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

    this.time.delayedCall(wrongDelay + (wrong.length ? 700 : 300), () => {
      new ResultPanel(this, {
        stars,
        coins,
        onNext: () => this.next(),
        onRetry: () => goTo(this, 'Level'),
      });
    });
  }

  private markWrong(it: ItemObj): void {
    const x = it.img.x + it.img.displayWidth / 2 - 14;
    const y = it.img.y - it.img.displayHeight / 2 + 14;
    const g = this.add.graphics().setDepth(50).setPosition(x, y);
    g.fillStyle(COLOR.terracotta, 1).fillCircle(0, 0, 26);
    g.lineStyle(STROKE_THIN, COLOR.ink, 1).strokeCircle(0, 0, 26);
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
    g.fillStyle(COLOR.card, 1).fillRoundedRect(x - 110, y - 40, 220, 80, 40);
    g.lineStyle(STROKE_THIN, COLOR.ink, 1).strokeRoundedRect(x - 110, y - 40, 220, 80, 40);
    g.fillStyle(COLOR.mustard, 1).fillCircle(x - 66, y, 26);
    g.lineStyle(STROKE_THIN, COLOR.ink, 1).strokeCircle(x - 66, y, 26);
    g.lineStyle(3, COLOR.ink, 1).strokeCircle(x - 66, y, 13);
    this.coinText = this.add
      .text(x + 20, y - 2, String(save.get().progress.coins), { ...TEXT.body, fontStyle: '700' })
      .setOrigin(0.5);
  }

  /** İlk bölümde: ilk eşyayı doğru yerine taşıyan hayalet parmak. Oyuncu dokununca kaybolur. */
  private showHand(): void {
    if (this.finished || this.board.placedCount > 0) return;
    const item = this.items.find((i) => !i.placed && i.img.visible);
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
    const to = this.fridge.placementCenter(zone, start, item.width);
    const from = { x: item.img.x, y: item.img.y };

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
