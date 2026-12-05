/**
 * Reklam katmanı. Oyunun geri kalanı yalnızca `ads` ile konuşur.
 *
 * TWA aşaması: DisabledAdProvider kullanılır. Interstitial hiç gösterilmez,
 * `rewardedEnabled` false döner ve UI rewarded butonlarını GİZLER.
 *
 * Native (Capacitor) aşaması: AdMobProvider yazılıp aşağıdaki `createProvider`
 * içinde seçilir. Oyun kodunda başka hiçbir yer değişmez.
 */

export type RewardedPlacement =
  | 'double_coins' // bölüm sonu kazancı 2x
  | 'hint' // ipucu
  | 'extra_space' // sığdırma bölümünde +alan
  | 'remove_item' // bir eşyayı çıkar
  | 'offline_bonus' // çevrimdışı kazanç 3x
  | 'daily_spin'; // günlük çark

export type InterstitialPlacement = 'level_end' | 'story_break';

export interface AdProvider {
  readonly name: string;
  init(): Promise<void>;
  isRewardedReady(placement: RewardedPlacement): boolean;
  /** true = oyuncu reklamı sonuna kadar izledi, ödül verilmeli. */
  showRewarded(placement: RewardedPlacement): Promise<boolean>;
  showInterstitial(placement: InterstitialPlacement): Promise<void>;
}

class DisabledAdProvider implements AdProvider {
  readonly name = 'disabled';
  async init(): Promise<void> {}
  isRewardedReady(): boolean {
    return false;
  }
  async showRewarded(): Promise<boolean> {
    return false;
  }
  async showInterstitial(): Promise<void> {}
}

/** AdMob politikası ve oyuncuyu kaçırmamak için sıklık kuralları. */
const RULES = {
  noInterstitialBeforeLevel: 3, // ilk 3 bölümde hiç interstitial yok
  levelsBetweenInterstitials: 3,
  minSecondsBetweenInterstitials: 90,
};

function createProvider(): AdProvider {
  // Native geçişte: if (Capacitor.isNativePlatform()) return new AdMobProvider();
  return new DisabledAdProvider();
}

class AdService {
  private lastInterstitialAt = 0;
  private levelsSinceInterstitial = 0;

  constructor(private provider: AdProvider) {}

  init(): Promise<void> {
    return this.provider.init();
  }

  /** UI bunu kontrol eder: false ise rewarded butonları hiç çizilmez. */
  get rewardedEnabled(): boolean {
    return this.provider.name !== 'disabled';
  }

  isRewardedReady(p: RewardedPlacement): boolean {
    return this.rewardedEnabled && this.provider.isRewardedReady(p);
  }

  showRewarded(p: RewardedPlacement): Promise<boolean> {
    if (!this.isRewardedReady(p)) return Promise.resolve(false);
    return this.provider.showRewarded(p);
  }

  /**
   * Bölüm bittiğinde çağrılır; kurallara uyuyorsa interstitial gösterir.
   * @param totalLevelsCompleted oyuncunun şimdiye kadar bitirdiği bölüm sayısı
   */
  async maybeShowInterstitial(p: InterstitialPlacement, totalLevelsCompleted: number): Promise<void> {
    this.levelsSinceInterstitial++;
    if (totalLevelsCompleted < RULES.noInterstitialBeforeLevel) return;
    if (this.levelsSinceInterstitial < RULES.levelsBetweenInterstitials) return;
    const now = Date.now();
    if (now - this.lastInterstitialAt < RULES.minSecondsBetweenInterstitials * 1000) return;
    if (this.provider.name === 'disabled') return;
    this.levelsSinceInterstitial = 0;
    this.lastInterstitialAt = now;
    await this.provider.showInterstitial(p);
  }
}

export const ads = new AdService(createProvider());
