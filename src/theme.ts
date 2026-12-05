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
