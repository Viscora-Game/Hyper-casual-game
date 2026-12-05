import Phaser from 'phaser';
import { COLOR, PRESS_DEPTH, STROKE, shade } from '../theme';
import { feedback } from '../services/feedback';

/** İkonu çizen fonksiyon: (0,0) merkezli, verilen yarıçap içinde çizer. */
export type IconDrawer = (g: Phaser.GameObjects.Graphics, r: number) => void;

/** Yuvarlak kâğıt buton (ayarlar, geri vb.). Dokunma alanı görselden büyüktür. */
export class IconButton extends Phaser.GameObjects.Container {
  private face: Phaser.GameObjects.Container;
  private pressed = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    draw: IconDrawer,
    onClick: () => void,
    radius = 62,
  ) {
    super(scene, x, y);

    const shadow = scene.add.graphics();
    shadow.fillStyle(COLOR.ink, 0.16).fillCircle(0, PRESS_DEPTH + 8, radius);
    shadow.fillStyle(shade(COLOR.card, 0.82), 1).fillCircle(0, PRESS_DEPTH, radius);

    const bg = scene.add.graphics();
    bg.fillStyle(COLOR.card, 1).fillCircle(0, 0, radius);
    bg.fillStyle(0xffffff, 0.6).fillEllipse(-radius * 0.2, -radius * 0.52, radius * 1.1, radius * 0.4);

    const icon = scene.add.graphics();
    draw(icon, radius * 0.5);

    this.face = scene.add.container(0, 0, [bg, icon]);
    this.add([shadow, this.face]);

    // Başparmak için en az ~48dp: görselden biraz büyük bir dokunma alanı.
    const hit = radius * 2 + 40;
    this.setSize(hit, hit);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerdown', () => {
      this.pressed = true;
      this.face.y = PRESS_DEPTH;
      feedback.haptic(10);
    });
    this.on('pointerup', () => {
      if (!this.pressed) return;
      this.pressed = false;
      this.face.y = 0;
      onClick();
    });
    this.on('pointerout', () => {
      this.pressed = false;
      this.face.y = 0;
    });

    scene.add.existing(this);
  }
}

/** Ayarlar ikonu: üç kaydırıcı çizgisi. */
export const drawSettingsIcon: IconDrawer = (g, r) => {
  const knobs = [-0.45, 0.4, -0.1];
  g.lineStyle(STROKE, COLOR.ink, 1);
  [-0.6, 0, 0.6].forEach((row, i) => {
    const y = row * r;
    g.lineBetween(-r, y, r, y);
    g.fillStyle(knobs[i] > 0 ? COLOR.terracotta : COLOR.mustard, 1);
    g.fillCircle(knobs[i] * r * 1.6, y, r * 0.26);
    g.strokeCircle(knobs[i] * r * 1.6, y, r * 0.26);
  });
};

/** Geri ikonu: sola bakan ok. */
export const drawBackIcon: IconDrawer = (g, r) => {
  g.lineStyle(STROKE + 2, COLOR.ink, 1);
  g.beginPath();
  g.moveTo(r * 0.35, -r * 0.75);
  g.lineTo(-r * 0.45, 0);
  g.lineTo(r * 0.35, r * 0.75);
  g.strokePath();
};
