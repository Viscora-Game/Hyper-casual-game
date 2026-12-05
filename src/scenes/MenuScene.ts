import Phaser from 'phaser';
import { CSS, TEXT } from '../theme';
import { t, onLangChange } from '../services/i18n';
import { save } from '../services/save';
import { PaperButton } from '../ui/PaperButton';
import { IconButton, drawSettingsIcon } from '../ui/IconButton';
import { SettingsPanel } from '../ui/SettingsPanel';
import { goTo, fadeIn } from './transition';
import * as THREE from 'three';
import { Stage3D } from '../three/stage';
import { Street, STREET_CAMERA } from '../three/street';

/** Sokak sahnesi bir kez kurulur, menüye her dönüşte yeniden kullanılır. */
let street: { scene: THREE.Scene; s: Street } | undefined;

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

    this.setupStreet();

    this.title = this.add.text(W / 2, H * 0.14, '', TEXT.title).setOrigin(0.5);
    this.tagline = this.add
      .text(W / 2, H * 0.14 + 100, '', { ...TEXT.body, color: CSS.terracotta })
      .setOrigin(0.5);

    this.playButton = new PaperButton(this, W / 2, H * 0.8, '', {
      pulse: true,
      onClick: () => this.play(),
    });

    new IconButton(this, W - 120, 150, drawSettingsIcon, () => this.openSettings());

    this.add.text(W / 2, H - 60, `v${__APP_VERSION__}`, { ...TEXT.small, color: CSS.card }).setOrigin(0.5).setAlpha(0.7);

    this.refreshTexts();
    const off = onLangChange(() => this.refreshTexts());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
  }

  /** 3D sokak sahnesi: ev, kamyonet, koliler ve aile. */
  private setupStreet(): void {
    const stage = Stage3D.get();
    street ??= (() => {
      const scene = new THREE.Scene();
      const s = new Street(scene);
      scene.add(s);
      void s.build();
      return { scene, s };
    })();
    stage.bind(this, street.scene);
    stage.camera.position.copy(STREET_CAMERA.pos);
    stage.camera.lookAt(STREET_CAMERA.look);
    stage.camera.updateMatrixWorld();
    const s = street.s;
    const off = stage.onTick((dt) => s.update(dt));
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
