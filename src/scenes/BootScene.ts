import Phaser from 'phaser';
import { ITEMS, itemTextureKey, iconTextureKey } from '../art/items';

/** Varlıkları yükler, sonra menüye geçer. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    // Eşya ikonları (bölge etiketleri vb.): tools/render ile Kenney (CC0) 3D modellerinden üretildi.
    for (const def of Object.values(ITEMS)) {
      this.load.image(itemTextureKey(def.id), `assets/items/${def.id}.png`);
      this.load.image(iconTextureKey(def.id), `assets/icons/${def.id}.png`);
    }
  }

  create(): void {
    this.scene.start('Menu');
  }
}
