# Token Tycoon 🪙

AI startap tycoon oyunu (Expo + React Native, Expo Router). Bakıda kiçik ofisdən milyard dollarlıq AI şirkətinə.

Hər gediş = 1 ay. Mühəndis işə götür, GPU al, modeli öyrət, funksiya burax, marketinq et, investisiya cəlb et
(Seed → Series A → B → C) və şirkətin dəyəri **$1B**-a çatanda **IPO** et. Yolda təsadüfi hadisələr:
viral demo, rəqib açıq model, Big Tech-in mühəndis ovu, satınalma təklifi və s.

**Sonluqlar:** IPO · satınalma (exit) · AGI · iflas · zombi startap (60 ay)

## İşə salmaq

```bash
npm install
npx expo start
```

## Struktur

- `src/lib/game/engine.ts` — bütün oyun məntiqi və balans (saf funksiyalar)
- `src/lib/game/GameProvider.tsx` — vəziyyət + avtomatik yadda saxlama (AsyncStorage)
- `src/app/index.tsx` — başlıq ekranı, `src/app/play.tsx` — idarə paneli
- `assets/` — loqo və ikonlar
