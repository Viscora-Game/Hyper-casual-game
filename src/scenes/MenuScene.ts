import Phaser from 'phaser';
import { COLOR, CSS, TEXT } from '../theme';
import { t, onLangChange } from '../services/i18n';
import { save } from '../services/save';
import { PaperButton } from '../ui/PaperButton';
import { IconButton, drawSettingsIcon } from '../ui/IconButton';
import { SettingsPanel } from '../ui/SettingsPanel';
import { goTo, fadeIn } from './transition';

export class MenuScene extends Phaser.Scene {
  private title!: Phaser.GameObjects.Text;
  private tagline!: Phaser.GameObjects.Text;
  private playButton!: PaperButton;
  private settingsOpen = false;

  constructor() {
    super('Menu');
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    this.settingsOpen = false;
    fadeIn(this);

    // Zemin: kâğıt + altta kum rengi "yer" şeridi
    this.add.rectangle(0, 0, W, H, COLOR.paper).setOrigin(0);
    const groundY = H * 0.6;
    this.add.rectangle(0, groundY, W, H - groundY, COLOR.sand).setOrigin(0);

    this.title = this.add.text(W / 2, H * 0.15, '', TEXT.title).setOrigin(0.5);
    this.tagline = this.add
      .text(W / 2, H * 0.15 + 100, '', { ...TEXT.body, color: CSS.terracotta })
      .setOrigin(0.5);

    // Evin zemin çizgisi şeridin üst kenarına otursun (SVG'de zemin y=320/360).
    const house = this.add.image(W / 2, groundY, 'house').setOrigin(0.5, 320 / 360);
    this.tweens.add({
      targets: house,
      scaleY: { from: 1, to: 1.012 },
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.playButton = new PaperButton(this, W / 2, H * 0.76, '', {
      pulse: true,
      onClick: () => this.play(),
    });

    new IconButton(this, W - 120, 150, drawSettingsIcon, () => this.openSettings());

    this.add.text(W / 2, H - 60, `v${__APP_VERSION__}`, TEXT.small).setOrigin(0.5);

    this.refreshTexts();
    const off = onLangChange(() => this.refreshTexts());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
  }

  private refreshTexts(): void {
    this.title.setText(t('game.title'));
    this.tagline.setText(t('game.tagline'));
    const p = save.get().progress;
    this.playButton.setLabel(p.levelsCompleted > 0 ? t('menu.continue') : t('menu.play'));
  }

  private openSettings(): void {
    if (this.settingsOpen) return;
    this.settingsOpen = true;
    new SettingsPanel(this, () => (this.settingsOpen = false));
  }

  private play(): void {
    if (this.settingsOpen) return;
    goTo(this, save.get().introSeen ? 'Level' : 'Intro');
  }
}
