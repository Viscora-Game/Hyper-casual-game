/**
 * "Sıcak kâğıt" (A) görsel kimliği.
 * Bütün renkler, kontur kalınlıkları ve köşe yarıçapları buradan gelir:
 * yeni bir renk ya da kalınlık eklemeden önce bu dosyayı genişlet.
 */
export const COLOR = {
  paper: 0xf4e9d8, // zemin
  card: 0xfbf7ef, // kart / panel yüzeyi
  sand: 0xead9bf, // tepsi, ikincil yüzey
  ink: 0x3b2a20, // kontur ve ana metin
  terracotta: 0xc8553d, // ana eylem
  olive: 0x7a8b3c, // olumlu / açık
  mustard: 0xe0a93b, // vurgu, yıldız
  navy: 0x2d3a4a, // derin vurgu
  inkSoft: 0x8a7462, // ikincil metin
  leaf: 0xa9b86a, // açık yeşil (marul, yaprak)
  skin: 0xebc29c, // karakter teni
} as const;

/** Phaser Text için CSS renk dizileri. */
export const CSS = {
  paper: '#F4E9D8',
  card: '#FBF7EF',
  ink: '#3B2A20',
  inkSoft: '#8A7462',
  terracotta: '#C8553D',
  olive: '#7A8B3C',
  mustard: '#E0A93B',
  navy: '#2D3A4A',
} as const;

export const STROKE = 6; // ana kontur (1080 px genişlik için)
export const STROKE_THIN = 4;
export const RADIUS = 30;
export const PRESS_DEPTH = 10; // butonun "kâğıt gölgesine" basma derinliği

export const FONT = '"Baloo 2", system-ui, sans-serif';

export const TEXT = {
  title: { fontFamily: FONT, fontSize: '96px', fontStyle: '700', color: CSS.ink },
  heading: { fontFamily: FONT, fontSize: '56px', fontStyle: '700', color: CSS.ink },
  body: { fontFamily: FONT, fontSize: '42px', fontStyle: '500', color: CSS.ink },
  small: { fontFamily: FONT, fontSize: '32px', fontStyle: '500', color: CSS.inkSoft },
  button: { fontFamily: FONT, fontSize: '54px', fontStyle: '700', color: CSS.card },
} satisfies Record<string, Phaser.Types.GameObjects.Text.TextStyle>;

/** Oyun dünyası genişliği; yükseklik cihaz oranına göre hesaplanır. */
export const GAME_WIDTH = 1080;

/** Rengi koyulaştırır/açar (k < 1 koyu, k > 1 açık). 3D düğme kenarları ve gölgeler için. */
export function shade(color: number, k: number): number {
  const ch = (s: number) => {
    const v = (color >> s) & 0xff;
    const out = k < 1 ? v * k : v + (255 - v) * (k - 1);
    return Math.max(0, Math.min(255, Math.round(out))) << s;
  };
  return ch(16) | ch(8) | ch(0);
}

/** Kabarık düğme yüzü: alt kenar (koyu ton), yumuşak gölge, yüz, üstte parlama. */
export function drawPuffy(
  g: Phaser.GameObjects.Graphics,
  w: number,
  h: number,
  r: number,
  fill: number,
  depth: number,
): void {
  g.fillStyle(COLOR.ink, 0.16).fillRoundedRect(-w / 2 + 4, -h / 2 + depth + 10, w - 8, h, r);
  g.fillStyle(shade(fill, 0.72), 1).fillRoundedRect(-w / 2, -h / 2 + depth, w, h, r);
}
export function drawPuffyFace(g: Phaser.GameObjects.Graphics, w: number, h: number, r: number, fill: number): void {
  g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, r);
  g.fillStyle(0xffffff, 0.2).fillRoundedRect(-w / 2 + 14, -h / 2 + 8, w - 28, h * 0.38, Math.min(r, h * 0.19));
}
