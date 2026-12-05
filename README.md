# Taşınma Günü (çalışma adı)

Dikey ekranda, tek elle oynanan sıcak bir yerleştirme bulmacası.
Sürekli taşınan bir ailenin çocuğu olarak her yeni evde eşyaları yerleştirirsin:
buzdolabı, gardırop, yatak altı, raflar… Çocuk büyür, evlenir, kendi çocuğu olur
ve hikâye yeni nesille devam eder.

## Teknoloji

| Parça | Seçim |
|---|---|
| Motor | Phaser 4 + TypeScript |
| Derleme | Vite |
| Dağıtım (1. aşama) | PWA → TWA (Bubblewrap) — reklamlar kapalı |
| Dağıtım (2. aşama) | Capacitor + AdMob |
| Görseller | Elle yazılmış SVG, "Sıcak kâğıt" paleti (`src/theme.ts`) |
| Ses | Yalnızca İngilizce seslendirme, her dilde altyazı |

## Çalıştırma

```bash
npm install
npm run dev       # geliştirme sunucusu (telefondan da aynı ağdan açılabilir)
npm run build     # tip kontrolü + üretim derlemesi (dist/)
npm run preview   # derlenmiş sürümü dene
npm run icons     # public/icons/icon.svg → PNG ikonlar
```

## Klasör yapısı

```
src/
  main.ts          oyun ayarları, font ve servis başlatma
  theme.ts         renk paleti, kontur, yazı stilleri (tek kaynak)
  scenes/          Boot, Menu, Intro, Level, geçişler
  ui/              PaperButton, IconButton, Toggle, SettingsPanel
  services/        ads (kapalı), save, i18n, feedback (ses/titreşim)
  data/            hayat evresi → ev → bölüm veri modeli
  locales/         tr.json, en.json
  assets/svg/      oyun görselleri
public/icons/      PWA ikonları
scripts/           yardımcı betikler
```

## Reklam katmanı

Oyun kodu yalnızca `src/services/ads.ts` içindeki `ads` nesnesini kullanır.
TWA aşamasında sağlayıcı kapalıdır: interstitial gösterilmez, rewarded butonları gizlenir.
Native aşamada sadece yeni bir `AdMobProvider` eklenir; sıklık kuralları
(ilk 3 bölümde reklam yok, 3 bölümde bir, en az 90 sn arayla) hazırdır.

## Tasarım kuralları

- Yalnızca `theme.ts` paletindeki renkler; gradyan, parlama ve bulanıklık yok.
- Her şeyde aynı kalın mürekkep konturu ve düz "kâğıt gölgesi".
- Dokunma alanları görselden büyük; tüm ana eylemler ekranın alt yarısında (başparmak bölgesi).
