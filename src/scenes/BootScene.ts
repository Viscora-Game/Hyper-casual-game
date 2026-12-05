import Phaser from 'phaser';
import houseSvg from '../assets/svg/house.svg?url';

/** Varlıkları yükler, sonra menüye geçer. SVG'ler hedef boyutta rasterleştirilir, böylece her ekranda nettir. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.svg('house', houseSvg, { width: 880, height: 792 });
  }

  create(): void {
    this.scene.start('Menu');
  }
}
