import Phaser from 'phaser';
import { ALL_ITEM_IDS, iconTextureKey } from '../art/items';

/** Varlıkları yükler, sonra menüye geçer. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    // Eşya ikonları (bölge etiketleri vb.): tools/render ile Kenney (CC0) 3D modellerinden üretildi.
    for (const id of ALL_ITEM_IDS) this.load.image(iconTextureKey(id), `assets/icons/${id}.png`);
  }

  create(): void {
    this.scene.start('Menu');
  }
}
