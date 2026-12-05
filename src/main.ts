import Phaser from 'phaser';
// Yalnızca Latin + Latin-ext (Türkçe karakterler) alt kümeleri: gereksiz font indirilmesin.
import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-ext-500.css';
import '@fontsource/baloo-2/latin-ext-700.css';
import { registerSW } from 'virtual:pwa-register';
import { GAME_WIDTH } from './theme';
import { ads } from './services/ads';
import { getLang } from './services/i18n';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { IntroScene } from './scenes/PlaceholderScene';
import { LevelScene } from './scenes/LevelScene';

registerSW({ immediate: true });

/**
 * Genişlik sabit (1080), yükseklik cihazın oranına göre: uzun telefonlarda
 * kenar boşluğu kalmaz, tablet/masaüstünde makul bir dikey orana sıkıştırılır.
 */
function gameHeight(): number {
  const aspect = window.innerHeight / Math.max(1, window.innerWidth);
  return Math.round(GAME_WIDTH * Phaser.Math.Clamp(aspect, 1.5, 2.3));
}

async function start(): Promise<void> {
  document.documentElement.lang = getLang();
  // Metinler font yüklenmeden çizilirse yedek fontla kalır; önce fontu bekle.
  await Promise.all([
    document.fonts.load('500 40px "Baloo 2"', 'ğüşıöçĞÜŞİÖÇ'),
    document.fonts.load('700 40px "Baloo 2"', 'ğüşıöçĞÜŞİÖÇ'),
  ]).catch(() => undefined);
  await ads.init();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_WIDTH,
    height: gameHeight(),
    // Saydam: bölüm ekranında altta three.js mutfağı görünür; diğer ekranlarda sayfa zemini (kâğıt rengi).
    transparent: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    input: { activePointers: 2 },
    render: { antialias: true },
    scene: [BootScene, MenuScene, IntroScene, LevelScene],
  });
  // Geliştirmede test/hata ayıklama için erişim
  if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
}

void start();
