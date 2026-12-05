import Phaser from 'phaser';
import houseSvg from '../assets/svg/house.svg?url';
import { ITEMS, itemTextureKey } from '../art/items';

/** Varlıkları yükler, sonra menüye geçer. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.svg('house', houseSvg, { width: 880, height: 792 });
    // Eşya ikonları (bölge etiketleri vb.): tools/render ile Kenney (CC0) 3D modellerinden üretildi.
    for (const def of Object.values(ITEMS)) {
      this.load.image(itemTextureKey(def.id), `assets/items/${def.id}.png`);
    }
  }

  create(): void {
    this.scene.start('Menu');
  }
}
