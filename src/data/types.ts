/**
 * Oyunun içerik modeli: Hayat evresi → Ev → Bölüm.
 * Yeni evre ya da ev eklemek yalnızca veri eklemektir; kod değişmez.
 */
import type { ZoneId } from '../mechanics/sorting/board';
import type { ItemId } from '../art/items';

/** Bölümün oynanış mekaniği. */
export type Mechanic =
  | 'packing' // şekilleri sınırlı alana tam sığdırma (koli, bavul, yatak altı)
  | 'sorting'; // kurallara göre yerleştirme (buzdolabı, gardırop, raf)

/** Eşyaların yerleştirildiği yer; görsel tema ve kurallar buna göre seçilir. */
export type StorageKind =
  | 'fridge'
  | 'wardrobe'
  | 'underbed'
  | 'bookshelf'
  | 'toybox'
  | 'kitchen_cabinet'
  | 'bathroom_cabinet'
  | 'moving_box'
  | 'suitcase';

/** Buzdolabı (sorting) bölümü: bölge kapasiteleri + tepsiye gelen eşyalar (sırasıyla). */
export interface FridgeLevelData {
  capacity: Partial<Record<ZoneId, number>>;
  items: ItemId[];
}

export interface LevelDef {
  id: string;
  mechanic: Mechanic;
  storage: StorageKind;
  /** Mekaniğe özel bölüm verisi. Diğer mekanikler eklendikçe buraya yeni alanlar gelir. */
  fridge?: FridgeLevelData;
}

export interface HouseDef {
  id: string;
  /** Çeviri anahtarı, ör. "houses.first_flat" */
  nameKey: string;
  levels: LevelDef[];
}

export interface StoryBreakDef {
  id: string;
  /** Bu hikâye arası hangi bölümden sonra gösterilir. */
  afterLevelId: string;
  /** Her kare: görsel anahtarı + (isteğe bağlı) İngilizce ses + altyazı anahtarı. */
  panels: { image: string; voice?: string; subtitleKey?: string }[];
}

export type LifeStageId =
  | 'childhood'
  | 'teen'
  | 'university'
  | 'first_job'
  | 'marriage'
  | 'parenthood';

export interface LifeStageDef {
  id: LifeStageId;
  nameKey: string;
  houses: HouseDef[];
  storyBreaks: StoryBreakDef[];
}
