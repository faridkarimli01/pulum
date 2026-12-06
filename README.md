# Pulum — şəxsi maliyyə meneceri

React Native + Expo (SDK 58, Expo Router) + Supabase + OpenAI.

## İmkanlar

- **Gəlir və xərclər** — kateqoriyalar, aylar üzrə siyahı, gəlir/xərc filtri, uzun basaraq silmə
- **AZN büdcə** — kateqoriya üzrə aylıq limitlər, aşma xəbərdarlıqları, keçən ayın limitlərini köçürmə
- **Kreditlər və borclar** — bank krediti / borc aldım / borc verdim, annuitet hesablaması, növbəti ödəniş tarixi, gecikmə xəbərdarlığı, ödəniş tarixçəsi; ödəniş avtomatik xərc kimi də yazıla bilər
- **AI analiz** — OpenAI son 3 ayın toplu rəqəmlərini təhlil edib Azərbaycan dilində xülasə, maliyyə sağlamlığı balı, müşahidələr və qənaət tövsiyələri verir

## Struktur

```
src/app/            ekranlar (Expo Router)
  (auth)/login.tsx  giriş / qeydiyyat
  (tabs)/           İcmal, Əməliyyatlar, Büdcə, Kreditlər, AI analiz
  transaction/new   yeni əməliyyat (modal)
  loan/new, [id]    kredit əlavə et / detallar
src/lib/            Supabase klienti, API, formatlama, kredit hesablamaları
supabase/migrations/001_init.sql          cədvəllər + RLS
supabase/functions/analyze-expenses/      OpenAI çağıran Edge Function
```

## Quraşdırma

### 1. Supabase
1. [supabase.com](https://supabase.com)-da layihə yaradın.
2. **SQL Editor**-da `supabase/migrations/001_init.sql` faylını işə salın.
3. **Project Settings → API**-dən `Project URL` və `anon public` açarını götürün.

### 2. AI funksiyası (OpenAI)
OpenAI açarı tətbiqə yazılmır — yalnız Supabase-də secret kimi saxlanılır.

```bash
npm i -g supabase
supabase login
supabase link --project-ref <PROJECT_REF>
supabase secrets set OPENAI_API_KEY=sk-...
supabase secrets set OPENAI_MODEL=gpt-4o-mini   # istəyə bağlı
supabase functions deploy analyze-expenses
```

### 3. Tətbiq
```bash
cp .env.example .env      # URL və anon key-i yazın
npm install
npx expo start            # Expo Go ilə QR kodu skan edin, "w" — brauzer
```

Codespaces-də: `npx expo start --tunnel` (telefon üçün) və ya `npx expo start --web`.

## Qeydlər
- Bütün cədvəllərdə Row Level Security aktivdir — hər istifadəçi yalnız öz məlumatlarını görür.
- AI-a xam əməliyyatlar yox, kateqoriya üzrə toplu rəqəmlər və ən böyük 10 xərc göndərilir.
- Kredit hesablaması annuitet düsturu ilə təxminidir; dəqiqlik üçün bankın qrafikindəki aylıq məbləği daxil edin.
