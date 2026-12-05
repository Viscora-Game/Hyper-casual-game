import Phaser from 'phaser';
import houseSvg from '../assets/svg/house.svg?url';
import { ITEMS, loadSvg, itemTextureKey } from '../art/items';
import { ITEM_1, itemDisplayWidth } from '../mechanics/sorting/fridge';

/** Sürüklerken büyütme payı: dokular çizim boyundan biraz büyük rasterleştirilir. */
const RASTER = 1.25;

/** Varlıkları yükler, sonra menüye geçer. SVG'ler hedef boyutta rasterleştirilir, böylece her ekranda nettir. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.svg('house', houseSvg, { width: 880, height: 792 });
    for (const def of Object.values(ITEMS)) {
      loadSvg(
        this,
        itemTextureKey(def.id),
        def.svg,
        Math.round(itemDisplayWidth(def.width) * RASTER),
        Math.round(ITEM_1 * RASTER),
      );
    }
  }

  create(): void {
    this.scene.start('Menu');
  }
}
