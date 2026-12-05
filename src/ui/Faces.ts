import Phaser from 'phaser';
import { COLOR, STROKE } from '../theme';

export type Mood = 'happy' | 'ok' | 'hmm';
export type Parent = 'mom' | 'dad';

const rad = Phaser.Math.DegToRad;

/**
 * Anne ve babanın sade, stilize yüzleri. Yüz detayı az tutuldu (bilinçli tercih):
 * kimlik saç şekli ve renkle, duygu ağız ve kaşla verilir.
 */
export function drawParentFace(scene: Phaser.Scene, x: number, y: number, r: number, who: Parent, mood: Mood) {
  const g = scene.add.graphics();
  g.setPosition(x, y);
  g.lineStyle(STROKE, COLOR.ink, 1);

  if (who === 'mom') {
    // Topuz + arka saç
    g.fillStyle(COLOR.terracotta, 1);
    g.fillCircle(0, -r * 1.05, r * 0.42);
    g.strokeCircle(0, -r * 1.05, r * 0.42);
    g.fillCircle(0, -r * 0.05, r * 1.08);
    g.strokeCircle(0, -r * 0.05, r * 1.08);
  }

  // Yüz
  g.fillStyle(COLOR.skin, 1);
  g.fillCircle(0, r * 0.08, r * 0.86);
  g.strokeCircle(0, r * 0.08, r * 0.86);

  if (who === 'mom') {
    // Alın perçemi
    g.fillStyle(COLOR.terracotta, 1);
    g.beginPath();
    g.arc(0, r * 0.08, r * 0.86, rad(200), rad(340), false);
    g.lineTo(r * 0.2, -r * 0.35);
    g.lineTo(-r * 0.15, -r * 0.42);
    g.closePath();
    g.fillPath();
    g.strokePath();
  } else {
    // Kısa saç + gözlük
    g.fillStyle(COLOR.navy, 1);
    g.beginPath();
    g.arc(0, r * 0.08, r * 0.9, rad(185), rad(355), false);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.lineStyle(STROKE - 2, COLOR.ink, 1);
    g.strokeCircle(-r * 0.32, r * 0.1, r * 0.22);
    g.strokeCircle(r * 0.32, r * 0.1, r * 0.22);
    g.lineBetween(-r * 0.1, r * 0.1, r * 0.1, r * 0.1);
    g.lineStyle(STROKE, COLOR.ink, 1);
  }

  // Gözler
  g.fillStyle(COLOR.ink, 1);
  const eyeY = r * 0.12;
  if (mood === 'happy') {
    // Gülen gözler: ters yay
    g.lineStyle(STROKE - 1, COLOR.ink, 1);
    for (const ex of [-r * 0.32, r * 0.32]) {
      g.beginPath();
      g.arc(ex, eyeY + r * 0.05, r * 0.1, rad(200), rad(340), false);
      g.strokePath();
    }
  } else {
    g.fillCircle(-r * 0.32, eyeY, r * 0.07);
    g.fillCircle(r * 0.32, eyeY, r * 0.07);
  }

  // Yanaklar
  g.fillStyle(COLOR.terracotta, 0.35);
  g.fillCircle(-r * 0.55, r * 0.38, r * 0.13);
  g.fillCircle(r * 0.55, r * 0.38, r * 0.13);

  // Ağız
  g.lineStyle(STROKE - 1, COLOR.ink, 1);
  const my = r * 0.45;
  if (mood === 'happy') {
    g.fillStyle(COLOR.terracotta, 1);
    g.beginPath();
    g.arc(0, my - r * 0.05, r * 0.24, rad(10), rad(170), false);
    g.closePath();
    g.fillPath();
    g.strokePath();
  } else if (mood === 'ok') {
    g.beginPath();
    g.arc(0, my - r * 0.12, r * 0.18, rad(30), rad(150), false);
    g.strokePath();
  } else {
    g.lineBetween(-r * 0.14, my + r * 0.02, r * 0.14, my - r * 0.04);
    // Kalkık kaş
    g.lineBetween(r * 0.2, -r * 0.12, r * 0.44, -r * 0.2);
  }

  return g;
}

/** 5 köşeli yıldız noktaları (merkez 0,0). */
export function starPoints(r: number): Phaser.Math.Vector2[] {
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const a = rad(-90 + i * 36);
    const rr = i % 2 === 0 ? r : r * 0.48;
    pts.push(new Phaser.Math.Vector2(Math.cos(a) * rr, Math.sin(a) * rr));
  }
  return pts;
}
