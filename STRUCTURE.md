# Site structure · 網站架構

How the app is put together: screens, files, data and automation.
(README.md explains features; this file explains how the code is organised.)

## The big picture

A static web app: plain HTML/CSS/JS, **no build step, no dependencies**, hosted on
GitHub Pages (`Student135-Git/elder-app`, branch `main`). `index.html` loads every
script as a classic `<script>` tag that shares globals. There is no framework and no
router library: `app.js` reads the URL hash (`#shop`, `#food-menu`, …) and calls the
matching render function in `renderView()` (app.js:615) — the single dispatcher for
every screen.

Data lives in three places:

1. **This phone** (localStorage through the `store` helper) — water cups, walking
   log, medicine list, doctor visits, ride trips, event reminders, cart draft, home
   address, text size, consent choices. Personal daily-life data never leaves the phone.
2. **Supabase** (our project; URL + anon key in `config.js`) — elder accounts
   (sign-in for cleaning/walk bookings) and KindWorld volunteer posts. The anon key
   is public by design; **Row Level Security in the SQL files is the real security
   boundary.**
3. **GitHub (Actions)** — `events.json` is refreshed every morning at 06:00 Taiwan
   time by the *Update Hualien events* workflow.

## Screens (hash routes)

| Route | Screen 中文 | Rendered by |
|---|---|---|
| (none) | 首頁 — six big buttons 食衣住行健樂 + red 119 | `renderHome()` app.js |
| `#food`, `#transport`, `#body`, `#fun`, `#medicine` | Category pages (lists of big action buttons) | `renderCategory()` app.js, buttons defined in `CATEGORIES` (app.js:12) |
| `#food-menu` | 今日菜單 Today's meals | `renderMenu` daily.js |
| `#food-water` | 喝水提醒 Water reminder | `renderWater` daily.js |
| `#shop` → `#cart` → `#order` | 日用品商店 shop → cart → order | `renderShop`/`renderCart` app.js, `renderOrder` notify.js |
| `#home` | 住 page — 打掃和陪伴散步 (needs sign-in) + 租輔具 (no sign-in) | `renderLive` live.js |
| `#home-clean` / `#home-walk` / `#home-rent` | Booking flow: township map → address check → tomorrow → time → 同意 → 確認 | `renderBook` live.js |
| `#home-aids` | 租輔具 device list | `renderAids` live.js |
| `#go-ride` | 預約交通 Book a ride (taxi / 復康巴士, saves 我的行程) | `renderRide` ride.js (self-registers into `DAILY_PAGES`, ride.js:181) |
| `#go-home` | 帶我回家 Take me home | `renderGoHome` daily.js |
| `#body-walk` | 散步紀錄 Walking log | `renderWalk` daily.js |
| `#body-tips` | 健康知識 Health tips | `renderTips` daily.js |
| `#med-pills` / `#med-visits` | 吃藥提醒 / 看診提醒 | `renderPills` / `renderVisits` daily.js |
| `#fun-exercise` / `#fun-dance` | 每日伸展 / 舞蹈 video pages | `renderVideoPage` fun.js |
| `#fun-events` | 花蓮活動 Hualien events (filters, 提醒我, 地圖) | `renderEvents` events.js |
| `#fun-wise` | 每日智慧語 Daily wise words | wisdom.js (self-registers into `DAILY_PAGES`, wisdom.js:159) |
| `#fun-music` / `#fun-games` | 音樂 / 遊戲 | `renderMusic` / `renderGame` daily.js |
| `#account` | 帳號 Sign-in / account screens | `renderAccount` account.js |
| `#ngo` | 志工 KindWorld volunteer posts | `renderNgo` account.js |
| `#terms` | 同意條款 Terms | `renderTerms` terms.js |
| `#family` | 家人聯絡 Family contacts | `renderFamily` notify.js |

Extension pattern: a page file registers its renderer into `DAILY_PAGES`
(daily.js:565) and app.js dispatches to it — that is how ride.js and wisdom.js
plug in without touching the dispatcher.

## Files

**Shell**

| File | Role |
|---|---|
| `index.html` | The only page; loads every script (order matters, see below) |
| `styles.css` | All styles; design tokens in the last "Palette: Sage & Cream" block |
| `config.js` | Supabase URL + anon keys (KindWorld + accounts), Google Maps key |
| `sw.js` | Service worker — notifications only, caches nothing |
| `manifest.webmanifest`, `icon.svg` | PWA install support |
| `app.js` | Router (`renderView`), home screen, `CATEGORIES`, shop + cart, text size, voice (zh-TW), toasts |

**Daily-life pages**

| File | Role |
|---|---|
| `daily.js` | `DAILY_PAGES` registry + meals, water, take-me-home, walk log, health tips, music, games, pills, visits |
| `fun.js` | Exercise/dance video pages |
| `wisdom.js` | Daily wise words (sayings list + read aloud) |
| `events.js` + `events-data.js` | Hualien events browser; `events-data.js` is the offline fallback built from `events.json` |
| `notify.js` | Order page, family contacts, reminder banners/notices |

**住 booking + maps**

| File | Role |
|---|---|
| `live.js` | 住 page, booking flow (cleaning 14:30–16:30, walk 06:00–07:00 / 15:00–16:00, devices delivery 10:00–11:00, always tomorrow), 我的預約 |
| `hualien-map.js` + `hualien-map-data.js` | 3D township picker |
| `address-map.js` | Google Maps address check + 用我現在的位置 geolocation (±300 m map, ±3 km township) |
| `ride.js` | Taxi / accessible-bus trip form (phones the car; the app does not book) |

**Accounts & volunteer**

| File | Role |
|---|---|
| `accounts.js` | Storage layer: account database when connected, otherwise this phone |
| `account.js` | Sign-in / account screens + NGO volunteer page |
| `kindworld.js` | Supabase client wrapper for KindWorld posts |
| `volunteer.js` | Volunteer post flow |
| `terms.js` | First-visit consent (save data, location) |

**Data & database**

| File | Role |
|---|---|
| `events.json` | Live event data, refreshed daily by GitHub Action |
| `data/curated-events.json` | Hand-curated bilingual events merged into the daily update |
| `database/accounts.sql` | Account tables + RLS (run in Supabase SQL Editor) |
| `database/kindworld-tables.sql` | Volunteer-post tables + RLS |
| `database/upgrade-2-accounts-ngo.sql`, `upgrade-3-requests.sql` | Schema migrations |
| `database/test` | Database test tool |

**Automation & tools**

| File | Role |
|---|---|
| `.github/workflows/update-events.yml` | Daily 06:00 Taiwan: runs `scripts/update-events.mjs`, commits `events.json` when changed |
| `.github/workflows/keep-database-awake.yml` | Keeps the Supabase project active |
| `scripts/update-events.mjs` | Scrapes hualien.travel + 文化部 open data, merges curated events, dedupes, drops past events |
| `scripts/build-fallback.mjs` | Rebuilds `events-data.js` from `events.json` |
| `tools/elder-accounts.js` | CLI: `node tools/elder-accounts.js add 王奶奶 123456` / `add-file elders.csv` / `list` |

## Script load order (index.html)

config → accounts → kindworld → volunteer → hualien-map-data → hualien-map →
address-map → live → notify → fun → events-data → events → daily → ride →
wisdom → account → terms → app.

`daily.js` defines `DAILY_PAGES`; ride.js and wisdom.js (loaded later) add their
own entries; `app.js` (last) starts the app. Anything a file uses at load time must
be defined in an earlier script.

## Booking data flow (住)

1. Elder taps 住 → `live.js` shows 打掃和陪伴散步 (sign-in gate → `accounts.js` →
   Supabase) and 租輔具 (no sign-in).
2. Booking: township on the 3D map (`hualien-map.js`) → typed address verified on
   Google Maps (`address-map.js`) → date is always tomorrow → time slot from
   `SERVICES`, grouped 早上/中午/下午/晚上 → 同意 unlocks 確認.
3. Bookings are saved **on this phone**; a slot already booked today shows 已預約.
   Cancel from 我的預約. Times live in `SERVICES`, periods in `PERIODS` (live.js).
