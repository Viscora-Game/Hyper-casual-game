import Phaser from 'phaser';
import { COLOR, CSS, FONT, RADIUS, TEXT, shade } from '../theme';
import { save, type Settings, type Lang } from '../services/save';
import { t, getLang, setLang, LANGS } from '../services/i18n';
import { feedback } from '../services/feedback';
import { Toggle } from './Toggle';
import { PaperButton } from './PaperButton';

const PANEL_W = 900;
const ROW_H = 132;

const ROWS: { key: keyof Settings; label: string }[] = [
  { key: 'music', label: 'settings.music' },
  { key: 'sfx', label: 'settings.sfx' },
  { key: 'voice', label: 'settings.voice' },
  { key: 'subtitles', label: 'settings.subtitles' },
  { key: 'haptics', label: 'settings.haptics' },
];

/**
 * Ekranın ortasında açılan ayarlar kartı. Arkadaki karartmaya dokunmak da kapatır.
 * Dil değişince kart kendini yeni dille yeniden kurar.
 */
export class SettingsPanel extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    private onClose: () => void,
  ) {
    super(scene, 0, 0);
    this.setDepth(1000);
    this.build(true);
    scene.add.existing(this);
  }

  private build(animateIn: boolean): void {
    this.removeAll(true);
    const { width: W, height: H } = this.scene.scale;

    const dim = this.scene.add.rectangle(0, 0, W, H, COLOR.ink, 0.4).setOrigin(0);
    dim.setInteractive();
    dim.on('pointerup', () => this.close());
    this.add(dim);

    const rowsH = ROW_H * (ROWS.length + 1);
    const panelH = 170 + rowsH + 230;
    const card = this.scene.add.container(W / 2, H / 2);
    // Kart içine düşen dokunuşlar karartmaya geçip paneli kapatmasın.
    const blocker = this.scene.add.zone(0, 0, PANEL_W, panelH).setInteractive();
    card.add(blocker);

    const g = this.scene.add.graphics();
    const R = RADIUS + 26;
    g.fillStyle(COLOR.ink, 0.22).fillRoundedRect(-PANEL_W / 2 + 6, -panelH / 2 + 22, PANEL_W - 12, panelH, R);
    g.fillStyle(shade(COLOR.card, 0.86), 1).fillRoundedRect(-PANEL_W / 2, -panelH / 2 + 12, PANEL_W, panelH, R);
    g.fillStyle(COLOR.card, 1).fillRoundedRect(-PANEL_W / 2, -panelH / 2, PANEL_W, panelH, R);
    card.add(g);

    let y = -panelH / 2 + 95;
    card.add(this.scene.add.text(0, y, t('settings.title'), TEXT.heading).setOrigin(0.5));
    y += 110;

    const left = -PANEL_W / 2 + 70;
    const right = PANEL_W / 2 - 70;

    // Dil seçimi
    card.add(this.scene.add.text(left, y, t('settings.language'), TEXT.body).setOrigin(0, 0.5));
    card.add(this.languageSwitch(right - 130, y));
    y += ROW_H;

    const settings = save.get().settings;
    ROWS.forEach((row) => {
      const sep = this.scene.add.graphics();
      sep.lineStyle(3, COLOR.sand, 1).lineBetween(left, y - ROW_H / 2, right, y - ROW_H / 2);
      card.add(sep);
      card.add(this.scene.add.text(left, y, t(row.label), TEXT.body).setOrigin(0, 0.5));
      card.add(
        new Toggle(this.scene, right - 75, y, settings[row.key], (v) =>
          save.update((d) => (d.settings[row.key] = v)),
        ),
      );
      y += ROW_H;
    });

    card.add(
      new PaperButton(this.scene, 0, panelH / 2 - 120, t('settings.close'), {
        width: 420,
        height: 130,
        fill: COLOR.card,
        textColor: CSS.ink,
        fontSize: 48,
        onClick: () => this.close(),
      }),
    );

    this.add(card);

    if (animateIn) {
      dim.setAlpha(0);
      this.scene.tweens.add({ targets: dim, alpha: 1, duration: 160 });
      card.setScale(0.9).setAlpha(0);
      this.scene.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
    }
  }

  /** TR | EN segment kontrolü. Seçili olan lacivert dolgulu. */
  private languageSwitch(cx: number, cy: number): Phaser.GameObjects.Container {
    const segW = 130;
    const segH = 84;
    const c = this.scene.add.container(cx, cy);
    const current = getLang();

    const frame = this.scene.add.graphics();
    frame.fillStyle(shade(COLOR.sand, 0.86), 1).fillRoundedRect(-segW, -segH / 2, segW * 2, segH, segH / 2);
    frame.fillStyle(COLOR.sand, 1).fillRoundedRect(-segW, -segH / 2 + 5, segW * 2, segH - 5, segH / 2);
    c.add(frame);

    LANGS.forEach((lang: Lang, i) => {
      const x = -segW / 2 + i * segW;
      const selected = lang === current;
      if (selected) {
        const sel = this.scene.add.graphics();
        sel.fillStyle(shade(COLOR.navy, 0.7), 1).fillRoundedRect(x - segW / 2 + 4, -segH / 2 + 8, segW - 8, segH - 8, (segH - 8) / 2);
        sel.fillStyle(COLOR.navy, 1).fillRoundedRect(x - segW / 2 + 4, -segH / 2 + 4, segW - 8, segH - 12, (segH - 12) / 2);
        c.add(sel);
      }
      const label = this.scene.add
        .text(x, -2, lang.toUpperCase(), {
          fontFamily: FONT,
          fontSize: '38px',
          fontStyle: '700',
          color: selected ? CSS.card : CSS.ink,
        })
        .setOrigin(0.5);
      c.add(label);
      const hit = this.scene.add.zone(x, 0, segW, segH + 30).setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => {
        if (lang === getLang()) return;
        feedback.haptic(8);
        setLang(lang);
        this.build(false);
      });
      c.add(hit);
    });

    return c;
  }

  private close(): void {
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      duration: 140,
      onComplete: () => {
        this.destroy();
        this.onClose();
      },
    });
  }
}
