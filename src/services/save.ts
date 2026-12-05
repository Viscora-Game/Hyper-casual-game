export type Lang = 'tr' | 'en';

export interface Settings {
  music: boolean;
  sfx: boolean;
  voice: boolean;
  subtitles: boolean;
  haptics: boolean;
}

export interface SaveData {
  version: 1;
  lang: Lang | null; // null = cihaz dilini kullan
  settings: Settings;
  introSeen: boolean;
  progress: {
    stageId: string;
    levelIndex: number;
    coins: number;
    stars: Record<string, number>; // levelId -> 0..3
    levelsCompleted: number; // reklam sıklığı ve istatistik için toplam sayaç
  };
}

const KEY = 'tasinma.save.v1';

const DEFAULTS: SaveData = {
  version: 1,
  lang: null,
  settings: { music: true, sfx: true, voice: true, subtitles: true, haptics: true },
  introSeen: false,
  progress: { stageId: 'childhood', levelIndex: 0, coins: 0, stars: {}, levelsCompleted: 0 },
};

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function readStorage(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return clone(DEFAULTS);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...clone(DEFAULTS),
      ...parsed,
      settings: { ...DEFAULTS.settings, ...parsed.settings },
      progress: { ...DEFAULTS.progress, ...parsed.progress },
    };
  } catch {
    return clone(DEFAULTS);
  }
}

let data = readStorage();

export const save = {
  get(): Readonly<SaveData> {
    return data;
  },
  update(mutator: (d: SaveData) => void): void {
    mutator(data);
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // Depolama dolu ya da gizli mod: oyun yine de oynanabilir kalsın.
    }
  },
  reset(): void {
    data = clone(DEFAULTS);
    localStorage.removeItem(KEY);
  },
};
