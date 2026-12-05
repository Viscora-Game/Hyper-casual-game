import Phaser from 'phaser';
import { COLOR, CSS, RADIUS, STROKE, TEXT, shade } from '../theme';
import { t } from '../services/i18n';
import { feedback } from '../services/feedback';
import { PaperButton } from './PaperButton';
import { drawParentFace, starPoints, type Mood } from './Faces';

export interface ResultOptions {
  stars: 1 | 2 | 3;
  coins: number;
  onNext: () => void;
  onRetry: () => void;
  /** false: yüzler çizilmez (anne-baba 3D sahnede görünüyor). */
  faces?: boolean;
}

const MOOD: Record<1 | 2 | 3, Mood> = { 3: 'happy', 2: 'ok', 1: 'hmm' };
const LINE: Record<Mood, string> = { happy: 'result.great', ok: 'result.good', hmm: 'result.hmm' };

/**
 * "Annen ve baban eve geldi!" kartı: yüzler, konuşma balonu (altyazı), yıldızlar, ödül.
 * Seslendirme dosyaları eklendiğinde feedback.voice aynı anahtarla sesi de çalar.
 */
export class ResultPanel extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, opts: ResultOptions) {
    super(scene, 0, 0);
    this.setDepth(900);
    const { width: W, height: H } = scene.scale;
    const mood = MOOD[opts.stars];

    const dim = scene.add.rectangle(0, 0, W, H, COLOR.ink, opts.faces === false ? 0.12 : 0.35).setOrigin(0).setInteractive();
    this.add(dim);

    const cardW = 940;
    const cardH = opts.stars < 3 ? 900 : 760;
    const cy = H - cardH / 2 - 50;
    const card = scene.add.container(W / 2, cy);

    const g = scene.add.graphics();
    g.fillStyle(COLOR.ink, 0.22).fillRoundedRect(-cardW / 2 + 6, -cardH / 2 + 22, cardW - 12, cardH, RADIUS + 26);
    g.fillStyle(shade(COLOR.card, 0.86), 1).fillRoundedRect(-cardW / 2, -cardH / 2 + 12, cardW, cardH, RADIUS + 26);
    g.fillStyle(COLOR.card, 1).fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, RADIUS + 26);

    // Yüzler kartın üst kenarından "eve giriyormuş" gibi yükselir
    if (opts.faces !== false) {
      const faceY = -cardH / 2 - 10;
      const mom = drawParentFace(scene, -120, faceY + 140, 96, 'mom', mood);
      const dad = drawParentFace(scene, 120, faceY + 140, 96, 'dad', mood);
      card.add([mom, dad]);
      scene.tweens.add({ targets: [mom, dad], y: `-=${215}`, duration: 380, ease: 'Back.easeOut', delay: 120 });
    }
    card.add(g);

    let y = -cardH / 2 + 80;
    card.add(scene.add.text(0, y, t('result.home'), TEXT.heading).setOrigin(0.5));
    y += 70;

    // Konuşma balonu = altyazı
    const line = t(LINE[mood]);
    const bubbleText = scene.add
      .text(0, y + 70, `“${line}”`, { ...TEXT.body, align: 'center', wordWrap: { width: cardW - 160 } })
      .setOrigin(0.5);
    const bh = Math.max(120, bubbleText.height + 50);
    const bubble = scene.add.graphics();
    bubble.fillStyle(COLOR.sand, 1).fillRoundedRect(-cardW / 2 + 50, y + 70 - bh / 2, cardW - 100, bh, 26);
    bubble.fillTriangle(-140, y + 70 - bh / 2 + 2, -100, y + 70 - bh / 2 + 2, -150, y + 70 - bh / 2 - 34);
    card.add([bubble, bubbleText]);
    feedback.voice(scene, `vo_${LINE[mood].replace('.', '_')}`, LINE[mood]);
    y += 70 + bh / 2 + 95;

    // Yıldızlar
    [-170, 0, 170].forEach((sx, i) => {
      const earned = i < opts.stars;
      const star = scene.add.graphics();
      star.fillStyle(earned ? COLOR.mustard : shade(COLOR.sand, 0.92), 1);
      star.lineStyle(STROKE + 2, earned ? shade(COLOR.mustard, 0.72) : shade(COLOR.sand, 0.78), 1);
      const pts = starPoints(i === 1 ? 76 : 62);
      star.fillPoints(pts, true);
      star.strokePoints(pts, true);
      star.setPosition(sx, i === 1 ? y - 16 : y).setScale(0);
      card.add(star);
      scene.tweens.add({
        targets: star,
        scale: 1,
        duration: 320,
        ease: 'Back.easeOut',
        delay: 500 + i * 220,
        onStart: () => earned && feedback.haptic(14),
      });
    });
    y += 105;

    // Ödül
    const coinG = scene.add.graphics();
    coinG.fillStyle(COLOR.mustard, 1).fillCircle(-60, y, 30);
    coinG.lineStyle(STROKE, shade(COLOR.mustard, 0.72), 1).strokeCircle(-60, y, 30);
    coinG.lineStyle(4, shade(COLOR.mustard, 0.72), 1).strokeCircle(-60, y, 16);
    card.add(coinG);
    card.add(scene.add.text(-16, y, `+${opts.coins}`, { ...TEXT.heading, color: CSS.ink }).setOrigin(0, 0.5));
    y += 120;

    card.add(new PaperButton(scene, 0, y, t('result.next'), { onClick: opts.onNext, pulse: opts.stars === 3 }));
    if (opts.stars < 3) {
      card.add(
        new PaperButton(scene, 0, y + 150, t('result.retry'), {
          width: 480,
          height: 124,
          fontSize: 44,
          fill: COLOR.card,
          textColor: CSS.ink,
          onClick: opts.onRetry,
        }),
      );
    }

    this.add(card);
    card.y = H + cardH;
    scene.tweens.add({ targets: card, y: cy, duration: 380, ease: 'Cubic.easeOut' });
    dim.setAlpha(0);
    scene.tweens.add({ targets: dim, alpha: 1, duration: 200 });
    scene.add.existing(this);
  }
}
