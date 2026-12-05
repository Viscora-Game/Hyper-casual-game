import type { LevelDef, LifeStageDef } from './types';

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
      ],
    },
  ],
  storyBreaks: [],
};

/** Şimdilik oynanabilir bölümler sırayla tek listede. */
export const ALL_LEVELS: LevelDef[] = CHILDHOOD.houses.flatMap((h) => h.levels);
