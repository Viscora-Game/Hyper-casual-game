import Phaser from 'phaser';
import { COLOR, STROKE, STROKE_THIN } from '../../theme';
import { ZONE_ORDER, type ZoneId, type SortingBoard } from './board';
import { itemTextureKey, type ItemId } from '../../art/items';

/** Buzdolabı geometrisi (oyun birimi, genişlik 1080). Yükseklik sabit: 800. */
export const FRIDGE_H = 800;
export const SLOT = 146; // hücre kenarı
export const GAP = 8; // hücreler arası
export const ITEM_1 = 132; // 1 hücrelik eşyanın çizim boyu
export const itemDisplayWidth = (w: 1 | 2) => (w === 1 ? ITEM_1 : ITEM_1 * 2 + GAP + SLOT - ITEM_1);

const BODY = { x: 40, w: 760 };
const INSET = 22;
const TAG_COL = 84; // sol iç kenardaki bölge etiketleri sütunu
const DOOR = { x: 818, w: 228 };

/** Bölgenin "doğru eşya" ipucu ikonu. */
const ZONE_ICON: Record<ZoneId, ItemId> = {
  drinks: 'milk',
  dairy: 'cheese',
  ready: 'pot',
  meat: 'fish',
  produce: 'carrot',
};

export interface ZoneGeom {
  zone: ZoneId;
  vertical: boolean;
  /** Hücre merkezleri. */
  slots: { x: number; y: number }[];
}

/** Satırların merkez y'si (buzdolabının üstüne göre) ve kapak hücrelerinin y'leri. */
const ROW_Y: Record<Exclude<ZoneId, 'drinks'>, number> = { dairy: 112, ready: 282, meat: 452, produce: 662 };
const DOOR_Y = [150, 400, 650];

export class FridgeView {
  readonly zones: Record<ZoneId, ZoneGeom>;
  private highlight: Phaser.GameObjects.Graphics;

  constructor(
    private scene: Phaser.Scene,
    private top: number,
    private board: SortingBoard,
  ) {
    this.zones = {} as Record<ZoneId, ZoneGeom>;
    const innerLeft = BODY.x + INSET + TAG_COL;
    const innerRight = BODY.x + BODY.w - INSET;
    const cx = (innerLeft + innerRight) / 2;

    for (const zone of ZONE_ORDER) {
      const n = board.capacity(zone);
      if (zone === 'drinks') {
        this.zones[zone] = {
          zone,
          vertical: true,
          slots: DOOR_Y.slice(0, n).map((y) => ({ x: DOOR.x + DOOR.w / 2, y: top + y })),
        };
      } else {
        const total = n * SLOT + (n - 1) * GAP;
        const x0 = cx - total / 2 + SLOT / 2;
        this.zones[zone] = {
          zone,
          vertical: false,
          slots: Array.from({ length: n }, (_, i) => ({ x: x0 + i * (SLOT + GAP), y: top + ROW_Y[zone] })),
        };
      }
    }

    this.draw();
    this.highlight = scene.add.graphics().setDepth(5);
  }

  /** Eşyanın hücre grubundaki merkezi (2 hücrelikte iki hücrenin ortası). */
  placementCenter(zone: ZoneId, start: number, width: number): { x: number; y: number } {
    const s = this.zones[zone].slots;
    const a = s[start];
    const b = s[start + width - 1];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  /** Bırakma noktasına en yakın geçerli yer; yoksa null. */
  findDrop(x: number, y: number, width: number): { zone: ZoneId; start: number } | null {
    let best: { zone: ZoneId; start: number; d: number } | null = null;
    for (const zone of ZONE_ORDER) {
      const g = this.zones[zone];
      for (let start = 0; start + width <= g.slots.length; start++) {
        if (!this.board.fits(zone, start, width)) continue;
        const c = this.placementCenter(zone, start, width);
        const dx = Math.abs(c.x - x);
        const dy = Math.abs(c.y - y);
        if (dx > SLOT * 0.8 || dy > SLOT * 0.75) continue;
        const d = dx * dx + dy * dy;
        if (!best || d < best.d) best = { zone, start, d };
      }
    }
    return best ? { zone: best.zone, start: best.start } : null;
  }

  showHighlight(target: { zone: ZoneId; start: number } | null, width: number): void {
    this.highlight.clear();
    if (!target) return;
    const c = this.placementCenter(target.zone, target.start, width);
    const w = width * SLOT + (width - 1) * GAP;
    this.highlight.lineStyle(STROKE, COLOR.olive, 1);
    this.highlight.strokeRoundedRect(c.x - w / 2, c.y - SLOT / 2, w, SLOT, 18);
  }

  private draw(): void {
    const s = this.scene;
    const T = this.top;
    const g = s.add.graphics().setDepth(1);

    // Ayaklar + gövde + kâğıt gölgesi
    g.fillStyle(COLOR.ink, 1);
    g.fillRoundedRect(BODY.x + 60, T + FRIDGE_H - 10, 70, 34, 8);
    g.fillRoundedRect(BODY.x + BODY.w - 130, T + FRIDGE_H - 10, 70, 34, 8);
    g.fillRoundedRect(BODY.x, T + 12, BODY.w, FRIDGE_H, 34);
    g.fillStyle(COLOR.card, 1).fillRoundedRect(BODY.x, T, BODY.w, FRIDGE_H, 34);
    g.lineStyle(STROKE, COLOR.ink, 1).strokeRoundedRect(BODY.x, T, BODY.w, FRIDGE_H, 34);

    // İç hazne
    const ix = BODY.x + INSET;
    const iw = BODY.w - INSET * 2;
    g.fillStyle(COLOR.paper, 1).fillRoundedRect(ix, T + INSET, iw, FRIDGE_H - INSET * 2, 18);
    g.lineStyle(STROKE_THIN, COLOR.ink, 1).strokeRoundedRect(ix, T + INSET, iw, FRIDGE_H - INSET * 2, 18);
    g.lineBetween(ix + TAG_COL, T + INSET, ix + TAG_COL, T + 550);

    // Raflar
    for (const y of [192, 362, 532]) {
      g.fillStyle(COLOR.sand, 1).fillRect(ix, T + y, iw, 14);
      g.lineStyle(STROKE_THIN, COLOR.ink, 1).strokeRect(ix, T + y, iw, 14);
    }

    // Sebzelik çekmecesi
    g.fillStyle(COLOR.sand, 1).fillRoundedRect(ix + 12, T + 568, iw - 24, 192, 16);
    g.lineStyle(STROKE_THIN, COLOR.ink, 1).strokeRoundedRect(ix + 12, T + 568, iw - 24, 192, 16);

    // Açık kapak paneli + raf rayları
    g.fillStyle(COLOR.ink, 1).fillRoundedRect(DOOR.x, T + 22, DOOR.w, FRIDGE_H - 24, 28);
    g.fillStyle(COLOR.card, 1).fillRoundedRect(DOOR.x, T + 10, DOOR.w, FRIDGE_H - 24, 28);
    g.lineStyle(STROKE, COLOR.ink, 1).strokeRoundedRect(DOOR.x, T + 10, DOOR.w, FRIDGE_H - 24, 28);
    for (const y of DOOR_Y) {
      g.fillStyle(COLOR.sand, 1).fillRoundedRect(DOOR.x + 18, T + y + 58, DOOR.w - 36, 26, 8);
      g.lineStyle(STROKE_THIN, COLOR.ink, 1).strokeRoundedRect(DOOR.x + 18, T + y + 58, DOOR.w - 36, 26, 8);
    }

    // Hücreler (yalnızca bu bölümde açık olanlar)
    for (const zone of ZONE_ORDER) {
      for (const p of this.zones[zone].slots) {
        g.fillStyle(zone === 'produce' ? COLOR.paper : COLOR.sand, 0.7);
        g.fillRoundedRect(p.x - SLOT / 2, p.y - SLOT / 2, SLOT, SLOT, 18);
      }
    }

    // Bölge etiketleri: küçük kâğıt kart + ipucu ikonu
    const tag = (zone: ZoneId, x: number, y: number, size: number) => {
      const tg = s.add.graphics().setDepth(2);
      tg.fillStyle(COLOR.card, 1).fillRoundedRect(x - size / 2, y - size / 2, size, size, 14);
      tg.lineStyle(STROKE_THIN, COLOR.ink, 1).strokeRoundedRect(x - size / 2, y - size / 2, size, size, 14);
      s.add.image(x, y, itemTextureKey(ZONE_ICON[zone])).setDisplaySize(size - 16, size - 16).setDepth(3);
    };
    for (const zone of ['dairy', 'ready', 'meat', 'produce'] as const) {
      if (this.board.capacity(zone) > 0) tag(zone, ix + TAG_COL / 2, T + ROW_Y[zone], 66);
    }
    if (this.board.capacity('drinks') > 0) tag('drinks', DOOR.x + DOOR.w / 2, T + 46, 54);
  }
}
