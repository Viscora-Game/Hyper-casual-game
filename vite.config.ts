import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };
import { renderSavePlugin } from './tools/render/savePlugin';

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
    // Phaser'ın yükleyicisi data-URI SVG'leri (base64 olmayan) çözemiyor: SVG'ler dosya olarak kalsın.
    assetsInlineLimit: (file: string) => (file.endsWith('.svg') ? false : undefined),
  },
  plugins: [
    renderSavePlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: 'Taşınma Günü',
        short_name: 'Taşınma Günü',
        description: 'Taşınan bir ailenin evini yerleştir, büyü, kendi hikâyeni yaz.',
        lang: 'tr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F4E9D8',
        theme_color: '#F4E9D8',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // .woff yedekleri önbelleğe alınmaz; tüm hedef tarayıcılar woff2 destekler.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json,mp3,ogg,glb,obj,mtl}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
});
