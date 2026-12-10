# Qız Qalasının Açarı — Bakı hekayə oyunu

Bakıda keçən interaktiv hekayə oyunu (Expo + React Native, Expo Router).

Səadət nənənin məktubu səni gün batana qədər üç gizli işarəni — **buta**, **odlu ulduz** və **Xəzər dalğası** — tapmağa göndərir.
Yol İçərişəhər, Şirvanşahlar sarayı, Bulvar, Dağüstü park, Yanardağ və Atəşgahdan keçir.

- **Pul (₼)**, **enerji** və **etibar** seçimlərə təsir edir
- 5 fərqli sonluq (biri "əsl son")
- Oyun avtomatik yadda saxlanılır (AsyncStorage)

## İşə salmaq

```bash
npm install
npx expo start
```

## Struktur

- `src/lib/game/story.ts` — bütün səhnələr, seçimlər və əşyalar (hekayəni burada redaktə et)
- `src/lib/game/engine.ts` — oyun qaydaları, yadda saxlama
- `src/app/` — `index` (başlıq ekranı), `play` (səhnə), `journal` (gündəlik)
