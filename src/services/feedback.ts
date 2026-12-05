import { save } from './save';

/**
 * Ses efekti, seslendirme ve titreşim tek kapıdan geçer;
 * böylece ayarlardaki açma/kapama her yerde aynı şekilde uygulanır.
 */
export const feedback = {
  haptic(pattern: number | number[] = 12): void {
    if (!save.get().settings.haptics) return;
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  },

  sfx(scene: Phaser.Scene, key: string, volume = 0.8): void {
    if (!save.get().settings.sfx) return;
    if (scene.cache.audio.exists(key)) scene.sound.play(key, { volume });
  },

  /**
   * İngilizce seslendirme + seçili dilde altyazı.
   * Altyazıyı gösterme işi sahnenin; burada yalnızca olay yayınlanır.
   */
  voice(scene: Phaser.Scene, key: string, subtitleKey: string): void {
    const s = save.get().settings;
    if (s.voice && scene.cache.audio.exists(key)) scene.sound.play(key);
    if (s.subtitles) scene.events.emit('subtitle', subtitleKey);
  },
};
