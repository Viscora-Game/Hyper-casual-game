import Phaser from 'phaser';
import { COLOR, CSS, TEXT } from '../theme';
import { t } from '../services/i18n';
import { save } from '../services/save';
import { PaperButton } from '../ui/PaperButton';
import { IconButton, drawBackIcon } from '../ui/IconButton';
import { goTo, fadeIn } from './transition';

/**
 * Giriş hikâyesi ve bölüm sahnesi bir sonraki adımda yazılacak.
 * Şimdilik akışın (Menü → Giriş → Bölüm) uçtan uca çalıştığını gösteren yer tutucular.
 */
abstract class PlaceholderScene extends Phaser.Scene {
  protected abstract messageKey: string;
  protected abstract onContinue(): void;

  create(): void {
    const { width: W, height: H } = this.scale;
    fadeIn(this);
    this.add.rectangle(0, 0, W, H, COLOR.paper).setOrigin(0);
    new IconButton(this, 120, 150, drawBackIcon, () => goTo(this, 'Menu'));

    this.add.text(W / 2, H * 0.42, t('common.soon'), { ...TEXT.heading, color: CSS.terracotta }).setOrigin(0.5);
    this.add
      .text(W / 2, H * 0.42 + 90, t(this.messageKey), { ...TEXT.body, align: 'center', wordWrap: { width: W - 200 } })
      .setOrigin(0.5, 0);

    new PaperButton(this, W / 2, H * 0.76, t('menu.continue'), { onClick: () => this.onContinue() });
  }
}

export class IntroScene extends PlaceholderScene {
  protected messageKey = 'placeholder.intro';
  constructor() {
    super('Intro');
  }
  protected onContinue(): void {
    save.update((d) => (d.introSeen = true));
    goTo(this, 'Level');
  }
}

export class LevelScene extends PlaceholderScene {
  protected messageKey = 'placeholder.level';
  constructor() {
    super('Level');
  }
  protected onContinue(): void {
    goTo(this, 'Menu');
  }
}
