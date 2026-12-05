import type { LevelDef, LifeStageDef } from './types';
import type { ZoneId } from '../mechanics/sorting/board';
import { ITEMS, type ItemId } from '../art/items';

/** Tepsiye gelen sırayı karıştırır (tohumlu: her oynayışta aynı sıra). */
function mix<T>(seed: number, list: T[]): T[] {
  const a = [...list];
  let x = seed * 9301 + 49297;
  for (let i = a.length - 1; i > 0; i--) {
    x = (x * 9301 + 49297) % 233280;
    const j = Math.floor((x / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function fridgeLevel(id: string, capacity: Partial<Record<ZoneId, number>>, seed: number, items: ItemId[]): LevelDef {
  return { id, mechanic: 'sorting', storage: 'fridge', fridge: { capacity, items: mix(seed, items) } };
}

/**
 * Çocukluk evresi — ilk ev: küçük kiralık daire.
 * Buzdolabı bölümleri zorlaşarak ilerler: önce az bölge ve boşluklu raflar,
 * sonra tüm bölgeler ve tam sığma (boş hücre kalmaz).
 */
export const CHILDHOOD: LifeStageDef = {
  id: 'childhood',
  nameKey: 'stages.childhood',
  houses: [
    {
      id: 'first_flat',
      nameKey: 'houses.first_flat',
      levels: [
        {
          id: 'c1_fridge_1',
          mechanic: 'sorting',
          storage: 'fridge',
          fridge: {
            capacity: { drinks: 2, dairy: 3, produce: 4 },
            items: ['milk', 'apple', 'cheese', 'juice', 'carrot', 'yogurt', 'tomato'],
          },
        },
        {
          id: 'c1_fridge_2',
          mechanic: 'sorting',
          storage: 'fridge',
          fridge: {
            capacity: { drinks: 3, dairy: 4, meat: 4, produce: 4 },
            items: ['chicken', 'milk', 'lettuce', 'eggs', 'water', 'fish', 'apple', 'cheese', 'juice', 'carrot'],
          },
        },
        {
          id: 'c1_fridge_3',
          mechanic: 'sorting',
          storage: 'fridge',
          fridge: {
            capacity: { drinks: 3, dairy: 4, ready: 4, meat: 4, produce: 4 },
            items: [
              'pot', 'yogurt', 'fish', 'tomato', 'milk', 'eggs', 'cake', 'lettuce',
              'water', 'chicken', 'carrot', 'cheese', 'juice', 'apple',
            ],
          },
        },
        // Yeni eşyalar: meyveler, sütlü tatlılar
        fridgeLevel('c1_fridge_4', { drinks: 4, dairy: 4, produce: 4 }, 4, [
          'milk', 'cola', 'juice', 'water', 'cheese', 'pudding', 'yogurt', 'yogurt',
          'banana', 'orange', 'pear', 'grapes',
        ]),
        // Hazır yemek ve et rafları birlikte
        fridgeLevel('c1_fridge_5', { dairy: 4, ready: 4, meat: 4 }, 5, [
          'eggs', 'cheese', 'pudding', 'sandwich', 'salad', 'pizza', 'sausage', 'steak', 'chicken',
        ]),
        // Tüm bölgeler, her yerde biraz boşluk
        fridgeLevel('c1_fridge_6', { drinks: 4, dairy: 4, ready: 4, meat: 4, produce: 4 }, 6, [
          'cola', 'water', 'juice', 'milk', 'yogurt', 'pudding', 'yogurt', 'pie', 'soup',
          'ham', 'sausage', 'broccoli', 'strawberry', 'carrot', 'tomato',
        ]),
        // Büyük eşyalar: raflar tam dolar, sıralama önemli
        fridgeLevel('c1_fridge_7', { drinks: 3, dairy: 4, ready: 4, meat: 4, produce: 4 }, 7, [
          'milk', 'juice', 'cola', 'eggs', 'cheese', 'pudding', 'pizza', 'cake',
          'fish', 'ham', 'corn', 'eggplant', 'pepper', 'apple',
        ]),
        // Kapak rafı ikili: 6 içecek
        fridgeLevel('c1_fridge_8', { drinks: 6, dairy: 4, ready: 4, produce: 4 }, 8, [
          'milk', 'juice', 'water', 'cola', 'milk', 'water', 'cheese', 'yogurt', 'yogurt', 'pudding',
          'sandwich', 'soup', 'salad', 'sandwich', 'banana', 'grapes', 'orange', 'pear',
        ]),
        fridgeLevel('c1_fridge_9', { drinks: 5, dairy: 4, ready: 4, meat: 4, produce: 4 }, 9, [
          'juice', 'cola', 'milk', 'water', 'juice', 'eggs', 'yogurt', 'yogurt', 'pie', 'soup', 'salad',
          'ham', 'sausage', 'steak', 'corn', 'strawberry', 'pepper', 'broccoli',
        ]),
        fridgeLevel('c1_fridge_10', { drinks: 6, dairy: 4, ready: 4, meat: 4, produce: 4 }, 10, [
          'milk', 'milk', 'juice', 'cola', 'water', 'cola', 'eggs', 'cheese', 'yogurt', 'pot', 'pizza',
          'fish', 'ham', 'lettuce', 'carrot', 'tomato', 'eggplant',
        ]),
        fridgeLevel('c1_fridge_11', { drinks: 6, dairy: 4, ready: 4, meat: 4, produce: 4 }, 11, [
          'water', 'juice', 'milk', 'cola', 'juice', 'milk', 'pudding', 'pudding', 'yogurt', 'cheese',
          'cake', 'sandwich', 'salad', 'chicken', 'sausage', 'steak', 'apple', 'pear', 'orange', 'banana',
        ]),
        // İlk evin son bölümü: buzdolabı tıka basa dolu
        fridgeLevel('c1_fridge_12', { drinks: 6, dairy: 4, ready: 4, meat: 4, produce: 4 }, 12, [
          'water', 'water', 'juice', 'milk', 'cola', 'cola', 'eggs', 'yogurt', 'cheese', 'pie', 'soup',
          'sandwich', 'ham', 'sausage', 'steak', 'grapes', 'corn', 'broccoli', 'strawberry',
        ]),
      ],
    },
  ],
  storyBreaks: [],
};

/** Şimdilik oynanabilir bölümler sırayla tek listede. */
export const ALL_LEVELS: LevelDef[] = CHILDHOOD.houses.flatMap((h) => h.levels);

/**
 * Geliştirmede her bölümün çözülebilir olduğunu denetler: her bölgedeki eşyaların
 * toplam genişliği kapasiteyi aşmamalı, kapak rafına 2 hücrelik eşya gelmemeli.
 */
export function validateLevels(levels: LevelDef[]): string[] {
  const errors: string[] = [];
  for (const l of levels) {
    if (!l.fridge) continue;
    const need: Partial<Record<ZoneId, number>> = {};
    for (const id of l.fridge.items) {
      const d = ITEMS[id];
      need[d.zone] = (need[d.zone] ?? 0) + d.width;
      if (d.zone === 'drinks' && d.width > 1) errors.push(`${l.id}: ${id} kapak rafına sığmaz`);
    }
    for (const [z, n] of Object.entries(need)) {
      const cap = l.fridge.capacity[z as ZoneId] ?? 0;
      if (n > cap) errors.push(`${l.id}: ${z} ${n} hücre istiyor, kapasite ${cap}`);
    }
    if ((l.fridge.capacity.drinks ?? 0) > 6) errors.push(`${l.id}: kapak en fazla 6 içecek alır`);
  }
  return errors;
}

if (import.meta.env.DEV) {
  const errs = validateLevels(ALL_LEVELS);
  if (errs.length) console.error(['Bölüm verisi hatalı:', ...errs].join('\n'));
}
