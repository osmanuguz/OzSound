# ♫ OzSound — Bağımsız Sanatçılar İçin Ücretsiz Müzik Yayınlama & Keşif Platformu

**OzSound**, bağımsız müzisyenlerin ve beatmaker'ların MP3/WAV şarkılarını sıfır komisyonla ücretsiz yayınlayabildiği, etkileşimli dalga formlu (waveform) çalara ve **Web Audio API 3D Uzamsal Ses (Atmos HRTF)** motoruna sahip modern bir müzik platformudur.

## ✨ Özellikler
- **Ücretsiz MP3 / WAV / OGG Yükleme:** Yüklenen gerçek ses dosyaları tarayıcıda **IndexedDB**'de saklanır, sayfa yenilense de kaybolmaz.
- **🎧 3D Uzamsal Ses (Atmos Modu • Web Audio HRTF):** `PannerNode (HRTF)` + `BiquadFilterNode` ile **Standart Stereo**, **3D Atmos (HRTF)**, **Konser Salonu 360°** ve **Stüdyo Bas Boost** modları.
- **Etkileşimli Dalga Formu (Waveform) Çalar:** Dalga formunun herhangi bir yerine tıklayarak ileri/geri sarma, ses kontrolü, önceki/sonraki parça.
- **Keşfet, Çalma Listeleri & Sanatçı Stüdyosu:** Tür filtreleme, arama, beğeni, şarkı sözleri, zaman damgalı yorumlar ve dinlenme analitiği.
- **Teknolojiler:** React 19, TypeScript (strict), Tailwind CSS v4, Zustand (`persist`), Zod, IndexedDB, Web Audio API, Vitest & GitHub Actions CI/CD.

## 🚀 Kurulum

```bash
npm install --legacy-peer-deps
npm run dev
npm run typecheck
npm test
npm run build
```
