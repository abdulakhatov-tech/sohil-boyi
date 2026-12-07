# 🚀 Sohil bo'yi — deploy qo'llanmasi

Bu qo'llanma loyihani noldan jonli ishga tushirish uchun. Tartib bilan boring —
har bir qadam oldingisiga tayanadi. Taxminan **20–30 daqiqa**.

**Stack:** Next.js 15 · MongoDB (Mongoose) · Telegram bot (grammY) · Cloudinary · Vercel

Kerak bo'ladigan 3 ta tashqi hisob:
1. **Telegram bot** — YANGI bot (gogo-pizza boti bilan baham ko'rilmaydi)
2. **MongoDB** — gogo bilan BITTA cluster, lekin ALOHIDA baza nomi `sohil-boyi`
3. **Cloudinary** — gogo bilan BITTA akkaunt, lekin ALOHIDA papka `sohil-boyi`

> Baza allaqachon namuna menyu bilan to'ldirilgan (6 bo'lim, 16 taom). Deploydan
> keyin admin paneldan narx/rasmlarni tahrirlaysiz.

---

## 1. Telegram bot yaratish (@BotFather)

1. Telegramda [@BotFather](https://t.me/BotFather) ni oching → `/newbot`.
2. Bot nomi (ko'rinadigan): masalan **Sohil bo'yi**.
3. Bot username (`_bot` bilan tugashi shart): masalan `sohil_boyi_app_bot`.
4. BotFather sizga **token** beradi (`1234567890:AA...` ko'rinishida). Uni saqlang —
   bu `BOT_TOKEN`.
5. (ixtiyoriy) `/setuserpic` bilan logotip, `/setdescription` bilan tavsif qo'ying.

> ⚠️ Menyu tugmasi, buyruqlar va webhook'ni **qo'lda sozlamang** — buni deploydan
> keyin admin paneldagi bitta tugma avtomatik qiladi (6-qadam).

---

## 2. MongoDB — alohida baza

gogo-pizza'dagi o'sha cluster'dan foydalanamiz, faqat baza nomini almashtiramiz.

1. [MongoDB Atlas](https://cloud.mongodb.com) → o'sha cluster → **Connect** →
   **Drivers** → ulanish satrini nusxalang.
2. Satrdagi baza nomini **`sohil-boyi`** qiling. Masalan:
   ```
   mongodb+srv://USER:PAROL@cluster0.xxxx.mongodb.net/sohil-boyi?retryWrites=true&w=majority
   ```
   (`.net/` dan keyingi qism — aynan `sohil-boyi` bo'lsin. gogo'da bu boshqa nom.)
3. Bu to'liq satr — `MONGODB_URI`.

> Ikki brend bitta cluster'da, lekin har biri o'z bazasida yashaydi — ma'lumotlar
> aralashmaydi.

---

## 3. Cloudinary — alohida papka

gogo'dagi o'sha akkaunt. Papka `CLOUDINARY_FOLDER=sohil-boyi` orqali ajratiladi
(kodda shu qiymat standart), shuning uchun rasmlar aralashmaydi.

Cloudinary **Dashboard** dan oling:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

---

## 4. Maxfiy so'zlar o'ylab toping

Quyidagilarni o'zingiz yarating (uzun, tasodifiy satrlar — parol menejeri yoki
`openssl rand -hex 32`):

| O'zgaruvchi | Vazifasi |
|---|---|
| `ADMIN_PASSWORD` | Admin panel — oddiy admin |
| `SUPERADMIN_PASSWORD` | Admin panel — superadmin (menyu, namuna) |
| `OWNER_PASSWORD` | Admin panel — egasi (sozlamalar, setup) |
| `SESSION_SECRET` | Admin cookie imzosi (uzun tasodifiy satr) |
| `BOT_WEBHOOK_SECRET` | Telegram webhook himoyasi |
| `CRON_SECRET` | Cron (hisobot/eslatma) himoyasi |

> Uch parol har xil bo'lsin. Rollar: **owner** (hammasi) > **superadmin** (menyu) >
> **admin** (buyurtmalar).

---

## 5. Vercel'ga deploy

1. Kodni GitHub'ga yuklang (yangi, mustaqil repo — gogo bilan baham ko'rilmaydi):
   ```bash
   git remote add origin https://github.com/USERNAME/sohil-boyi.git
   git push -u origin main
   ```
2. [vercel.com](https://vercel.com) → **Add New → Project** → shu repo'ni tanlang.
3. Framework avtomatik **Next.js** aniqlanadi — o'zgartirmang.
4. **Environment Variables** bo'limiga quyidagilarni qo'shing (barchasi Production,
   Preview, Development uchun):

   | Nom | Qiymat |
   |---|---|
   | `APP_URL` | (hozircha `https://PROJECT.vercel.app` — 7-qadamda aniqlanadi) |
   | `MONGODB_URI` | 2-qadamdagi to'liq satr |
   | `BOT_TOKEN` | 1-qadamdagi token |
   | `BOT_USERNAME` | botingiz username'i, `@` siz (masalan `sohil_boyi_app_bot`) |
   | `BOT_WEBHOOK_SECRET` | 4-qadam |
   | `CLOUDINARY_CLOUD_NAME` | 3-qadam |
   | `CLOUDINARY_API_KEY` | 3-qadam |
   | `CLOUDINARY_API_SECRET` | 3-qadam |
   | `CLOUDINARY_FOLDER` | `sohil-boyi` |
   | `ADMIN_PASSWORD` | 4-qadam |
   | `SUPERADMIN_PASSWORD` | 4-qadam |
   | `OWNER_PASSWORD` | 4-qadam |
   | `SESSION_SECRET` | 4-qadam |
   | `CRON_SECRET` | 4-qadam |

   > `ADMIN_CHAT_ID` ni hali qo'shmaymiz — uni 6-qadamda olamiz.
5. **Deploy** bosing. Tugagach Vercel sizga manzil beradi
   (masalan `https://sohil-boyi.vercel.app`).
6. Agar manzil `APP_URL` dan farq qilsa: Vercel → **Settings → Environment Variables**
   da `APP_URL` ni to'g'ri manzilга tuzating va **Redeploy** qiling. (Oxirida `/` yo'q!)

---

## 6. Botni ulash (webhook + menyu tugmasi) — bitta bosishda

Deploydan keyin:

### 6a. Admin guruhni tayyorlash (buyurtmalar shu yerga tushadi)
1. Telegramda do'kon xodimlari uchun **guruh** oching.
2. Botingizni o'sha guruhga **admin** qilib qo'shing.
3. Guruhda `/id` yozing → bot **chat ID** (masalan `-1001234567890`) qaytaradi.
4. Vercel → **Settings → Environment Variables** → `ADMIN_CHAT_ID` = shu raqam →
   **Redeploy**.

   > `/id` bot ulanmaguncha javob bermasligi mumkin. Agar javob bermasa, avval 6b'ni
   > bajaring, keyin guruhда `/id` ni qayta yozing.

### 6b. Webhook va menyu tugmasini sozlash
1. `https://SIZNING-MANZIL.vercel.app/admin` ga kiring → **owner** paroli bilan.
2. **Sozlamalar** sahifasiga o'ting.
3. **"Botni sozlash" / Setup** tugmasini bosing.

Bu bitta tugma avtomatik qiladi:
- Telegram **webhook**'ni `/api/bot` ga ulaydi,
- pastki **"🍲 Menyu"** tugmasini Mini App'ga bog'laydi,
- bot buyruqlari ro'yxatini (`/start`, guruhda `/hisobot`, `/id`) o'rnatadi,
- bot username'ini bazaga saqlaydi (footer uchun).

Natijada "✅ Webhook o'rnatildi" degan xabar chiqishi kerak.

---

## 7. Tekshirish

- Telegramda botga `/start` yozing → menyu ochilsin, taomlar ko'rinsin.
- Sinov buyurtma bering → admin guruhga tugmalar bilan tushsin
  (**Qabul → Tayyor → Yo'lga chiqdi → Topshirildi**).
- Holatni o'zgartiring → mijozga avtomatik xabar borsin.
- `/admin` → buyurtma panelda ko'rinsin, statistikaga tushsin.

---

## 8. Cron (avtomatik hisobot)

- `vercel.json` da **kunlik hisobot** sozlangan: har kuni **18:00** (UTC) da
  `/api/cron/report` ishlaydi va admin guruhga kunlik hisobot yuboradi.
- Vercel `CRON_SECRET` o'rnatilgan bo'lsa, so'rovга avtomatik `Authorization: Bearer`
  sarlavhasini qo'shadi — qo'shimcha sozlash shart emas.
- **Vercel Hobby (bepul) rejada faqat kunlik cron** ishlaydi. Shuning uchun
  "qabul qilinmagan buyurtma" eslatmasi (`/api/cron/stale`) jadvalga qo'yilmagan;
  kerak bo'lsa Pro rejada yoki tashqi cron (masalan cron-job.org) orqali har
  bir-necha daqiqada chaqirish mumkin:
  ```
  POST https://SIZNING-MANZIL.vercel.app/api/cron/stale
  Header: Authorization: Bearer <CRON_SECRET>
  ```

---

## Muammolar

| Belgi | Sabab / yechim |
|---|---|
| Menyu bo'sh | `MONGODB_URI` baza nomi `sohil-boyi` emas, yoki noto'g'ri. |
| Botga `/start` javob bermaydi | 6b setup bajarilmagan, yoki `APP_URL`/`BOT_TOKEN` xato. |
| Pastdagi "Menyu" tugmasi yo'q | `APP_URL` `https://` bilan boshlanishi shart; tuzatib setup'ni qayta bosing. |
| Buyurtma guruhga tushmaydi | `ADMIN_CHAT_ID` noto'g'ri yoki bot guruhda admin emas. |
| Rasm yuklanmaydi | Cloudinary 3 ta kalit xato, yoki `CLOUDINARY_FOLDER` bo'sh. |
| Admin panelga kira olmayman | Parollar (`OWNER_PASSWORD` h.k.) va `SESSION_SECRET` o'rnatilganini tekshiring. |

---

## Qisqa yodnoma — env ro'yxati

`.env.example` — to'liq shablon. Vercel'ga aynan shu nomlar bilan qo'shiladi:

```
APP_URL, MONGODB_URI, BOT_TOKEN, BOT_USERNAME, BOT_WEBHOOK_SECRET, ADMIN_CHAT_ID,
CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_FOLDER,
ADMIN_PASSWORD, SUPERADMIN_PASSWORD, OWNER_PASSWORD, SESSION_SECRET, CRON_SECRET
```

> 🔒 Maxfiy qiymatlarni hech qachon `.env.example` yoki boshqa git fayliga yozmang —
> faqat Vercel env'ga va lokal `.env.local` (git kuzatmaydi) ga.
