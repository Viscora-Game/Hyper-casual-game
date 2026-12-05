/**
 * Buzdolabı eşyaları: doğru bölgesi ve kaç hücre kapladığı.
 * Görünüşleri Kenney Food Kit (CC0) 3D modellerinden gelir (three/models.ts);
 * arayüz ikonları tools/render ile aynı modellerden üretilir.
 */
import type { ZoneId } from '../mechanics/sorting/board';

export interface ItemDef {
  /** Doğru yeri: buzdolabındaki bölge. */
  zone: ZoneId;
  /** Kaç hücre kaplar (1 ya da 2). Kapak rafına yalnızca 1 hücrelikler sığar. */
  width: 1 | 2;
}

const def = (zone: ZoneId, width: 1 | 2 = 1): ItemDef => ({ zone, width });

export const ITEMS = {
  // İçecekler (kapak rafı)
  milk: def('drinks'),
  juice: def('drinks'),
  water: def('drinks'),
  cola: def('drinks'),
  // Süt ürünleri (üst raf)
  cheese: def('dairy'),
  yogurt: def('dairy'),
  eggs: def('dairy', 2),
  pudding: def('dairy'),
  cream: def('dairy'),
  // Hazır yemek (orta raf)
  pot: def('ready', 2),
  cake: def('ready', 2),
  pizza: def('ready', 2),
  pie: def('ready', 2),
  sandwich: def('ready'),
  salad: def('ready'),
  soup: def('ready'),
  // Et ve balık (alt raf)
  chicken: def('meat', 2),
  fish: def('meat', 2),
  ham: def('meat', 2),
  ribs: def('meat', 2),
  sausage: def('meat'),
  steak: def('meat'),
  // Meyve-sebze (sebzelik)
  lettuce: def('produce'),
  carrot: def('produce'),
  apple: def('produce'),
  tomato: def('produce'),
  banana: def('produce'),
  orange: def('produce'),
  pear: def('produce'),
  grapes: def('produce'),
  broccoli: def('produce'),
  onion: def('produce'),
  eggplant: def('produce'),
  pepper: def('produce'),
  corn: def('produce'),
} satisfies Record<string, ItemDef>;

export type ItemId = keyof typeof ITEMS;

export const ALL_ITEM_IDS = Object.keys(ITEMS) as ItemId[];

/** Yakın kadraj kare ikon (rozetler, arayüz). */
export const iconTextureKey = (id: ItemId) => `icon-${id}`;
