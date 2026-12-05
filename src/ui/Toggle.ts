import Phaser from 'phaser';
import { COLOR, shade } from '../theme';
import { feedback } from '../services/feedback';

const W = 150;
const H = 80;

/** Kâğıt tarzı açma/kapama anahtarı. Açık = zeytin yeşili. */
export class Toggle extends Phaser.GameObjects.Container {
  private track: Phaser.GameObjects.Graphics;
  private knob: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private value: boolean,
    private onChange: (v: boolean) => void,
  ) {
    super(scene, x, y);
    this.track = scene.add.graphics();
    this.knob = scene.add.graphics();
    const r = H / 2 - 8;
    this.knob.fillStyle(COLOR.ink, 0.18).fillCircle(0, 5, r);
    this.knob.fillStyle(shade(COLOR.card, 0.86), 1).fillCircle(0, 3, r);
    this.knob.fillStyle(COLOR.card, 1).fillCircle(0, 0, r);
    this.add([this.track, this.knob]);
    this.render(false);

    this.setSize(W + 40, H + 40);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerup', () => {
      this.value = !this.value;
      this.render(true);
      feedback.haptic(8);
      this.onChange(this.value);
    });
    scene.add.existing(this);
  }

  private render(animate: boolean): void {
    this.track.clear();
    const fill = this.value ? COLOR.olive : COLOR.sand;
    // İçe gömük ray: üstte koyu iç gölge, altta asıl renk.
    this.track.fillStyle(shade(fill, 0.8), 1).fillRoundedRect(-W / 2, -H / 2, W, H, H / 2);
    this.track.fillStyle(fill, 1).fillRoundedRect(-W / 2, -H / 2 + 6, W, H - 6, (H - 6) / 2);
    const targetX = this.value ? W / 2 - H / 2 : -W / 2 + H / 2;
    if (animate) {
      this.scene.tweens.add({ targets: this.knob, x: targetX, duration: 140, ease: 'Back.easeOut' });
    } else {
      this.knob.x = targetX;
    }
  }
}
