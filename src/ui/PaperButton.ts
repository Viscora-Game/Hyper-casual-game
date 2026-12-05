import Phaser from 'phaser';
import { COLOR, PRESS_DEPTH, RADIUS, TEXT, drawPuffy, drawPuffyFace, shade } from '../theme';
import { feedback } from '../services/feedback';

export interface PaperButtonOptions {
  width?: number;
  height?: number;
  fill?: number;
  textColor?: string;
  fontSize?: number;
  /** Ana eylem butonlarında hafif "nefes alma" animasyonu. */
  pulse?: boolean;
  onClick: () => void;
}

/**
 * Kabarık temel düğme: koyu tonlu alt kenar + yumuşak gölge + üstte parlama.
 * Basınca yüz gölgenin üstüne iner; bırakınca geri çıkar.
 */
export class PaperButton extends Phaser.GameObjects.Container {
  private face: Phaser.GameObjects.Container;
  private label: Phaser.GameObjects.Text;
  private pressed = false;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, opts: PaperButtonOptions) {
    super(scene, x, y);
    const w = opts.width ?? 600;
    const h = opts.height ?? 156;
    const fill = opts.fill ?? COLOR.terracotta;

    const r = Math.min(h / 2, RADIUS + 18);
    const shadow = scene.add.graphics();
    drawPuffy(shadow, w, h, r, fill, PRESS_DEPTH);

    const bg = scene.add.graphics();
    drawPuffyFace(bg, w, h, r, fill);

    this.label = scene.add
      .text(0, -4, text, {
        ...TEXT.button,
        ...(opts.textColor ? { color: opts.textColor } : {}),
        ...(opts.fontSize ? { fontSize: `${opts.fontSize}px` } : {}),
      })
      .setOrigin(0.5);
    // Açık zemin üstünde koyu yazı; renkli zeminde yazıya hafif koyu gölge
    if (!opts.textColor) this.label.setShadow(0, 4, `#${shade(fill, 0.6).toString(16).padStart(6, '0')}`, 0, false, true);

    this.face = scene.add.container(0, 0, [bg, this.label]);
    this.add([shadow, this.face]);

    this.setSize(w, h + PRESS_DEPTH);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerdown', () => {
      this.setPressed(true);
      feedback.haptic(10);
    });
    this.on('pointerup', () => {
      if (!this.pressed) return;
      this.setPressed(false);
      opts.onClick();
    });
    this.on('pointerout', () => this.setPressed(false));

    if (opts.pulse) {
      scene.tweens.add({
        targets: this,
        scale: { from: 1, to: 1.035 },
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    scene.add.existing(this);
  }

  setLabel(text: string): this {
    this.label.setText(text);
    return this;
  }

  private setPressed(down: boolean): void {
    this.pressed = down;
    this.face.y = down ? PRESS_DEPTH : 0;
  }
}
