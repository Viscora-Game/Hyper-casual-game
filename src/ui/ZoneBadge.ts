import Phaser from 'phaser';
import { COLOR } from '../theme';

/** Rozet halkasının rengi: her bölge kendi rengiyle tanınır. */
export const ZONE_COLOR = {
  drinks: 0x4f9a8a,
  dairy: COLOR.mustard,
  ready: COLOR.navy,
  meat: COLOR.terracotta,
  produce: COLOR.olive,
} as const;

/**
 * Bölge rozeti: renkli halka içinde eşya ikonu, yanında rafı gösteren küçük ok.
 * Sürüklenen eşya bu bölgenin üstündeyken hafifçe büyür (focus).
 */
export class ZoneBadge extends Phaser.GameObjects.Container {
  private focused = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    iconKey: string,
    color: number,
    pointer: 'right' | 'down',
    r = 50,
  ) {
    super(scene, x, y);
    const g = scene.add.graphics();
    // Ok: rozetin altından/yanından rafa doğru
    g.fillStyle(color, 1);
    if (pointer === 'right') g.fillTriangle(r - 6, -16, r - 6, 16, r + 20, 0);
    else g.fillTriangle(-16, r - 6, 16, r - 6, 0, r + 20);
    // Gölge + halka + iç yüz
    g.fillStyle(COLOR.ink, 0.22).fillCircle(0, 6, r);
    g.fillStyle(color, 1).fillCircle(0, 0, r);
    g.fillStyle(COLOR.card, 1).fillCircle(0, 0, r - 9);
    // İç yüzün üstünde hafif parlama: düz kâğıt yerine "çıkartma" hissi
    g.fillStyle(0xffffff, 0.55).fillEllipse(-r * 0.28, -r * 0.42, r * 0.7, r * 0.26);
    const icon = scene.add.image(0, 2, iconKey);
    icon.setDisplaySize((r - 12) * 1.7, (r - 12) * 1.7);
    this.add([g, icon]);
    scene.add.existing(this);
  }

  setFocus(on: boolean): void {
    if (on === this.focused) return;
    this.focused = on;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({ targets: this, scale: on ? 1.18 : 1, duration: 140, ease: on ? 'Back.easeOut' : 'Sine.easeOut' });
  }

  /** Bölüm açılışında sırayla belirme. */
  popIn(delay: number): void {
    this.setScale(0);
    this.scene.tweens.add({ targets: this, scale: 1, delay, duration: 280, ease: 'Back.easeOut' });
  }
}
