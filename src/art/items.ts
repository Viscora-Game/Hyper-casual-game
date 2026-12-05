/**
 * Buzdolabı eşyaları — elle yazılmış SVG, "Sıcak kâğıt" paleti.
 * 1 hücrelik eşyalar 100×100, 2 hücrelikler 208×100 viewBox kullanır.
 * Eşyalar alt kenara (y≈92) oturur, böylece rafta "duruyormuş" gibi görünür.
 */
import type { ZoneId } from '../mechanics/sorting/board';

export type ItemId =
  | 'milk'
  | 'juice'
  | 'water'
  | 'cheese'
  | 'yogurt'
  | 'eggs'
  | 'chicken'
  | 'fish'
  | 'lettuce'
  | 'carrot'
  | 'apple'
  | 'tomato'
  | 'pot'
  | 'cake';

export interface ItemDef {
  id: ItemId;
  /** Doğru yeri: buzdolabındaki bölge. */
  zone: ZoneId;
  /** Kaç hücre kaplar (1 ya da 2). */
  width: 1 | 2;
  svg: string;
}

const INK = '#3B2A20';
const CARD = '#FBF7EF';
const SAND = '#EAD9BF';
const TERRA = '#C8553D';
const OLIVE = '#7A8B3C';
const LEAF = '#A9B86A';
const MUSTARD = '#E0A93B';
const NAVY = '#2D3A4A';

function wrap(width: 1 | 2, body: string): string {
  const vw = width === 1 ? 100 : 208;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} 100">` +
    `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`
  );
}

const SHINE = (d: string) => `<path d="${d}" fill="none" stroke="${CARD}" stroke-width="4"/>`;

export const ITEMS: Record<ItemId, ItemDef> = {
  milk: {
    id: 'milk',
    zone: 'drinks',
    width: 1,
    svg: wrap(
      1,
      `<rect x="44" y="10" width="12" height="10" rx="2" fill="${TERRA}"/>
       <path d="M30 36 L38 20 L62 20 L70 36 Z" fill="${CARD}"/>
       <rect x="30" y="36" width="40" height="56" rx="3" fill="${CARD}"/>
       <rect x="30" y="54" width="40" height="18" fill="${NAVY}"/>`,
    ),
  },
  juice: {
    id: 'juice',
    zone: 'drinks',
    width: 1,
    svg: wrap(
      1,
      `<rect x="43" y="16" width="14" height="22" fill="${MUSTARD}"/>
       <rect x="40" y="8" width="20" height="10" rx="3" fill="${OLIVE}"/>
       <rect x="30" y="36" width="40" height="56" rx="12" fill="${MUSTARD}"/>
       <circle cx="50" cy="64" r="11" fill="${CARD}"/>
       <path d="M50 54 V74 M40 64 H60" stroke-width="3"/>`,
    ),
  },
  water: {
    id: 'water',
    zone: 'drinks',
    width: 1,
    svg: wrap(
      1,
      `<rect x="44" y="14" width="12" height="16" fill="${CARD}"/>
       <rect x="41" y="6" width="18" height="10" rx="3" fill="${NAVY}"/>
       <path d="M44 30 Q30 36 32 50 L32 84 Q32 92 40 92 L60 92 Q68 92 68 84 L68 50 Q70 36 56 30 Z" fill="${CARD}"/>
       <rect x="32" y="54" width="36" height="16" fill="${NAVY}"/>
       ${SHINE('M38 78 V84')}`,
    ),
  },
  cheese: {
    id: 'cheese',
    zone: 'dairy',
    width: 1,
    svg: wrap(
      1,
      `<path d="M10 90 L90 90 L90 52 L10 76 Z" fill="${MUSTARD}"/>
       <circle cx="68" cy="76" r="6" fill="${SAND}" stroke-width="3"/>
       <circle cx="42" cy="83" r="4" fill="${SAND}" stroke-width="3"/>
       <circle cx="82" cy="64" r="3" fill="${SAND}" stroke-width="3"/>`,
    ),
  },
  yogurt: {
    id: 'yogurt',
    zone: 'dairy',
    width: 1,
    svg: wrap(
      1,
      `<path d="M26 42 L74 42 L67 90 L33 90 Z" fill="${CARD}"/>
       <path d="M29 58 L71 58 L69 74 L31 74 Z" fill="${TERRA}" stroke-width="4"/>
       <rect x="22" y="32" width="56" height="12" rx="5" fill="${OLIVE}"/>`,
    ),
  },
  eggs: {
    id: 'eggs',
    zone: 'dairy',
    width: 2,
    svg: wrap(
      2,
      `${[40, 72, 104, 136, 168].map((x) => `<ellipse cx="${x}" cy="52" rx="14" ry="18" fill="${CARD}"/>`).join('')}
       <rect x="16" y="58" width="176" height="34" rx="8" fill="${SAND}"/>
       <path d="M56 66 V84 M88 66 V84 M120 66 V84 M152 66 V84" stroke-width="3"/>`,
    ),
  },
  chicken: {
    id: 'chicken',
    zone: 'meat',
    width: 2,
    svg: wrap(
      2,
      `<rect x="18" y="82" width="172" height="10" rx="5" fill="${CARD}"/>
       <path d="M50 82 Q40 30 104 30 Q168 30 158 82 Z" fill="${MUSTARD}"/>
       <ellipse cx="44" cy="62" rx="22" ry="14" fill="${MUSTARD}"/>
       <circle cx="22" cy="56" r="8" fill="${CARD}"/>
       <ellipse cx="164" cy="62" rx="22" ry="14" fill="${MUSTARD}"/>
       <circle cx="186" cy="56" r="8" fill="${CARD}"/>
       ${SHINE('M84 46 Q104 38 124 46')}`,
    ),
  },
  fish: {
    id: 'fish',
    zone: 'meat',
    width: 2,
    svg: wrap(
      2,
      `<path d="M150 60 L192 32 L184 60 L192 88 Z" fill="${NAVY}"/>
       <path d="M18 60 Q70 18 154 60 Q70 102 18 60 Z" fill="${CARD}"/>
       <path d="M80 40 Q92 60 80 80 M108 44 Q118 60 108 76" fill="none" stroke-width="4"/>
       <circle cx="46" cy="54" r="5" fill="${INK}" stroke="none"/>
       <path d="M30 68 Q36 72 42 68" fill="none" stroke-width="3"/>`,
    ),
  },
  lettuce: {
    id: 'lettuce',
    zone: 'produce',
    width: 1,
    svg: wrap(
      1,
      `<circle cx="32" cy="68" r="22" fill="${LEAF}"/>
       <circle cx="68" cy="68" r="22" fill="${LEAF}"/>
       <circle cx="50" cy="54" r="26" fill="${OLIVE}"/>
       <path d="M50 40 V76 M50 56 L39 47 M50 64 L61 55" fill="none" stroke-width="3"/>`,
    ),
  },
  carrot: {
    id: 'carrot',
    zone: 'produce',
    width: 1,
    svg: wrap(
      1,
      `<path d="M62 30 Q52 10 66 10 Q72 20 68 30 Z" fill="${OLIVE}"/>
       <path d="M70 32 Q84 12 94 22 Q86 32 74 36 Z" fill="${OLIVE}"/>
       <path d="M60 30 Q80 28 78 46 L30 90 Q20 96 20 86 L54 36 Q56 30 60 30 Z" fill="${MUSTARD}"/>
       <path d="M52 50 L60 55 M42 64 L50 68 M33 77 L39 80" stroke-width="3"/>`,
    ),
  },
  apple: {
    id: 'apple',
    zone: 'produce',
    width: 1,
    svg: wrap(
      1,
      `<path d="M50 42 Q50 30 55 22" fill="none"/>
       <path d="M55 30 Q66 18 74 26 Q64 36 55 30 Z" fill="${LEAF}"/>
       <path d="M50 42 Q30 30 22 54 Q20 84 42 90 Q50 93 58 90 Q80 84 78 54 Q70 30 50 42 Z" fill="${OLIVE}"/>
       ${SHINE('M33 58 Q33 50 38 47')}`,
    ),
  },
  tomato: {
    id: 'tomato',
    zone: 'produce',
    width: 1,
    svg: wrap(
      1,
      `<ellipse cx="50" cy="66" rx="32" ry="26" fill="${TERRA}"/>
       <path d="M50 42 L41 35 L46 45 L34 46 L50 50 L66 46 L54 45 L59 35 Z" fill="${OLIVE}" stroke-width="3"/>
       ${SHINE('M30 64 Q30 56 36 53')}`,
    ),
  },
  pot: {
    id: 'pot',
    zone: 'ready',
    width: 2,
    svg: wrap(
      2,
      `<rect x="20" y="52" width="28" height="12" rx="6" fill="${NAVY}"/>
       <rect x="160" y="52" width="28" height="12" rx="6" fill="${NAVY}"/>
       <rect x="40" y="44" width="128" height="48" rx="10" fill="${NAVY}"/>
       <path d="M36 44 Q104 12 172 44 Z" fill="${TERRA}"/>
       <circle cx="104" cy="24" r="6" fill="${CARD}"/>
       <path d="M54 68 H154" stroke="${CARD}" stroke-width="4"/>`,
    ),
  },
  cake: {
    id: 'cake',
    zone: 'ready',
    width: 2,
    svg: wrap(
      2,
      `<rect x="24" y="84" width="160" height="8" rx="4" fill="${SAND}"/>
       <rect x="40" y="48" width="128" height="38" rx="6" fill="${CARD}"/>
       <path d="M40 72 H168" stroke-width="3"/>
       <path d="M40 54 Q40 40 54 40 L154 40 Q168 40 168 54 Q160 64 150 56 Q140 66 130 56 Q120 66 110 56 Q100 66 90 56 Q80 66 70 56 Q60 66 50 56 Q44 62 40 54 Z" fill="${MUSTARD}"/>
       ${[76, 104, 132].map((x) => `<circle cx="${x}" cy="32" r="7" fill="${TERRA}"/>`).join('')}`,
    ),
  },
};

/** SVG'yi Phaser'a doku olarak yükler (base64 data-URI; düz data-URI Phaser'da çözülemiyor). */
export function loadSvg(scene: Phaser.Scene, key: string, svg: string, width: number, height: number): void {
  scene.load.svg(key, `data:image/svg+xml;base64,${btoa(svg)}`, { width, height });
}

export const itemTextureKey = (id: ItemId) => `item_${id}`;

/** Yakın kadraj kare ikon (rozetler, arayüz). */
export const iconTextureKey = (id: ItemId) => `icon-${id}`;
