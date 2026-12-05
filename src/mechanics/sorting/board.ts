/**
 * Kurallı yerleştirme (sorting) bölümünün saf mantığı — görüntüden bağımsız.
 * Her bölge bir hücre sırasıdır; 2 hücrelik eşyalar yan yana iki boş hücre ister.
 */

/** Buzdolabı bölgeleri. Her eşyanın tek bir doğru bölgesi vardır. */
export type ZoneId = 'drinks' | 'dairy' | 'ready' | 'meat' | 'produce';

export const ZONE_ORDER: ZoneId[] = ['dairy', 'ready', 'meat', 'produce', 'drinks'];

/** Kapak rafı dar: yalnızca 1 hücrelik (şişe/kutu) eşyalar sığar. */
const SINGLE_ONLY: ZoneId[] = ['drinks'];

export interface Placement {
  zone: ZoneId;
  start: number;
}

export class SortingBoard {
  readonly slots: Record<ZoneId, (number | null)[]>;
  private placements = new Map<number, Placement & { width: number }>();

  constructor(capacity: Partial<Record<ZoneId, number>>) {
    this.slots = {} as Record<ZoneId, (number | null)[]>;
    for (const z of ZONE_ORDER) this.slots[z] = new Array(capacity[z] ?? 0).fill(null);
  }

  capacity(zone: ZoneId): number {
    return this.slots[zone].length;
  }

  fits(zone: ZoneId, start: number, width: number): boolean {
    if (width > 1 && SINGLE_ONLY.includes(zone)) return false;
    const row = this.slots[zone];
    if (start < 0 || start + width > row.length) return false;
    for (let i = start; i < start + width; i++) if (row[i] !== null) return false;
    return true;
  }

  place(uid: number, zone: ZoneId, start: number, width: number): void {
    if (!this.fits(zone, start, width)) throw new Error(`Yerleşim geçersiz: ${zone}[${start}]`);
    for (let i = start; i < start + width; i++) this.slots[zone][i] = uid;
    this.placements.set(uid, { zone, start, width });
  }

  remove(uid: number): void {
    const p = this.placements.get(uid);
    if (!p) return;
    for (let i = p.start; i < p.start + p.width; i++) this.slots[p.zone][i] = null;
    this.placements.delete(uid);
  }

  placementOf(uid: number): Placement | undefined {
    return this.placements.get(uid);
  }

  get placedCount(): number {
    return this.placements.size;
  }
}

/** Yanlış yerleştirilen eşya sayısına göre 1–3 yıldız. */
export function starsFor(wrongCount: number): 1 | 2 | 3 {
  if (wrongCount === 0) return 3;
  if (wrongCount <= 2) return 2;
  return 1;
}

export const COINS_PER_STAR = 10;
