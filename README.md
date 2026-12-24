# 生活助手 · Daily Life Helper

A simple, large-button web app for older adults, based on the 藥 食 行 育 樂 住 home screen.
Plain HTML/CSS/JavaScript — no build step, no dependencies.

## Look

**Sage & Cream palette (December 2026):** Warm Cream `#FAF7EF` page, Soft Sage `#E8EFE5` cards and tiles, Forest Green `#315C48` for buttons, selected states and section marks, Warm Orange `#D99A52` for highlights (arrow circles, badges, the selected shop tab, "ends soon" chips, notes) — orange always carries dark brown text, never white, and is never used as text on a light background. The red 119 emergency button stays red on purpose. Dark mode is the same palette at night (deep forest `#15211B`, cream text). Tokens are the last "Palette: Sage & Cream" block in `styles.css`; section colours are `COLORS` in `app.js` (all Forest Green; the emoji icon tells sections apart). Round arrow buttons, a date pill, outlined pill tabs. Greeting with today's date (tap it to hear it). Dark mode follows the phone setting. Section colours live in `COLORS` at the top of `app.js`.

Motion: pages slide and fade between screens (direction follows forward / back), cards rise in once when the app opens, buttons ease down when pressed, the text size changes smoothly, product lists fade when you switch tabs, and the cart bar and quantity numbers pop when you add something. Everything is switched off automatically for people who turn on "reduce motion" on their phone.

## Features

- Six big categories on the home screen; each opens a page of large action buttons
- Chinese + English labels **inside** each button (the whole box is tappable)
- **A+** button: three text sizes, remembered on the phone
- **🔊** button: reads each button aloud in Mandarin (zh-TW) when tapped
- Working links: 119 emergency call, nearby pharmacy / restaurants / bus stops (Google Maps)
- Other buttons are placeholders that show "Coming soon"
- Phone Back button works; supports dark mode; can be added to the home screen

### Home screen and 住 (`live.js`)

- **Home:** six buttons in order — 食 🍴, 衣 👕, 住 🏠, 行 🚗, 育 📖, 樂 🎵 (icon above the name, labelled with just the single character) — and one red **119** button at the bottom that opens the phone dialler with 119 filled in. Everything fits one phone screen. Edit `CATEGORIES` in `app.js`.
- **衣 means daily-use things:** it opens the shop directly. 醫藥 is under 食; 每日智慧語, 健康知識 and 動腦遊戲 are under 育; the movement pages (每日伸展, 散步紀錄) are under 樂 (`hidden: true` keeps a section without a home button).
- **住 (`live.js`)** has two groups:
  - **打掃和陪伴散步 (Cleaning and a walk together):** the elder must sign in first (account database when connected, otherwise this phone). Cleaning 14:30–16:30; walk 06:00–07:00 or 15:00–16:00.
  - **租輔具 (Rent assistive devices):** five devices (助行器, 帶輪助行器, 高腳折疊椅, 單腳拐杖, 四腳拐杖); no sign-in; delivery 10:00–11:00.
  - Every booking: township (3D map) + typed address checked on a Google map → always tomorrow (no day choice) → time, grouped as 早上 Morning / 中午 Noon / 下午 Afternoon / 晚上 Night → **同意** unlocks **確認**. A time already booked that day shows as 已預約. Times are in `SERVICES`, periods in `PERIODS`. A 預約規則 (booking rules) note on the 住 page and the schedule step explains: every booking is for tomorrow, fixed service times, one booking per time per day, how to cancel.
  - 我的預約 lists the bookings made on this phone. 煮菜 and 我想當志工 were removed: volunteers use the KindWorld website.
- **First visit:** a screen asks to save data on this phone (like cookies) and, optionally, to use location. The address step always has **用我現在的位置找鄉鎮** (tapping it asks the phone for location): it picks the township and centres the map only if the phone's location is good enough (±300 m for the map, ±3 km for the township); the elder still types and checks the address, and volunteers navigate to the typed address. Change it later under 住 → 資料和位置設定.
- **Creating elder accounts:** `node tools/elder-accounts.js add 王奶奶 123456` (passwords need 6+ characters after upgrade 2), `add-file elders.csv` (name,password per line), or `list`. Needs the account database (`database/accounts.sql` + `DATABASE` in `config.js`).

### 樂 → 花蓮活動 Hualien events (`events.js`, `events-data.js`)

From a friend's project "Hualien Events & Reminders", rebuilt in this app's style:

- Browse events by township (地區) and type (類型); events whose end date has passed are hidden automatically; dated events come first, regular programs (樂齡學習中心) last.
- **提醒我** saves an event on this phone (我的提醒 tab). Saved events that start or end within 3 days show in a banner on the page and as a 🔔 notice on the home screen. It is a saved list, not a phone notification.
- **地圖** opens the venue in Google Maps.
- **The list updates itself every morning (06:00 Taiwan time).** The GitHub Action `.github/workflows/update-events.yml` runs `scripts/update-events.mjs`, which reads:
  - 花蓮旅遊網 hualien.travel (Hualien County Government tourism site) — this year's and next year's events;
  - 文化部 open data (cloud.culture.tw) — shows, exhibitions and festivals held in Hualien County;
  - `data/curated-events.json` — the bilingual list copied from hualieneventslist.netlify.app (adds English names and extra events).
  Duplicates are merged, past events dropped, and `events.json` is committed only when something changed. The page loads the newest `events.json`; `events-data.js` is the built-in copy used when it can't be reached (`node scripts/build-fallback.mjs` refreshes it).
- Run it by hand: GitHub → **Actions** → **Update Hualien events** → **Run workflow**. Locally: `node scripts/update-events.mjs`.
- Add or fix an event by hand in `data/curated-events.json`. GitHub pauses scheduled runs after 60 days without commits to the repo; press **Run workflow** (or push anything) to restart it.

### Daily-life pages (`daily.js`) and account database

- 今日菜單, 喝水提醒, 帶我回家, 散步紀錄, 健康知識, 聽音樂, 動腦遊戲 (memory match), 吃藥提醒, 看診預約 — all saved on this phone. Reminders show while the app is open and as a notice on the home screen; they are not phone notifications.
- **Account database:** run `database/accounts.sql` in your own Supabase project and fill in `DATABASE` in `config.js`. Account names and bcrypt-scrambled passwords are then kept there (`accounts.js`); passwords are never readable. With it empty, accounts stay on each phone. Tested only against a stand-in server, not a real Supabase project yet.

- **Account database, upgrade 2 (`database/upgrade-2-accounts-ngo.sql`)** — run it once in Supabase → SQL Editor after `accounts.sql`. It adds:
  - sign-in sessions (the phone keeps a random token; the database keeps only its SHA-256), sign out ends the session;
  - lockout: 5 wrong passwords lock the account for 10 minutes; new passwords need 6+ characters (NGOs 8+); old 4-character accounts still sign in;
  - change password and delete account (**👤 我的帳號**, `#account`, linked at the bottom of the home screen);
  - profile sync: volunteer points and hours follow the account to another phone;
  - **NGO accounts** (`#ngo`, `account.js`): an organisation applies with name, email, phone; it stays *pending* until you approve it. Approved NGOs publish volunteer work, saved in `ngo_missions` in KindWorld's mission format (`organizer` / `organizerId` come from the approved account) and sent to KindWorld's `missions` table when `KINDWORLD` in `config.js` is filled in. The work shows only in KindWorld, not in 生活助手.
  - Approve NGOs in the SQL Editor: `select * from ngo_requests;` then `select ngo_approve('帳號名稱');` (or `select ngo_approve('帳號名稱', false);` to reject). The app's public key cannot call these.
  - Tested in PGlite with `database/test/security-test.mjs` (see "Security model" below); the app flows were tested against `mock.js`.

### Look and checks

- **Home scenery:** Hualien's mountains and the Pacific at the bottom of the home screen (inline SVG in `index.html`), with waves that move and a sun or moon that follows the time of day. Off under "reduce motion".
- **App icon:** `icon.svg` (house with a heart over the mountains).
- Every page is checked at 360 px wide at the normal and largest text size: no sideways scrolling, tap targets at least 44 px, every control named. Works in dark mode.
- 住 bookings can't be made twice for the same service and day.

### 樂 Entertainment — 健康運動 & 有氧舞蹈 (`fun.js`)

From a friend's project 「樂・花蓮銀髮健康生活」, rebuilt in this app's style:

- **健康運動 Healthy exercise:** two playlists (銀髮族核心運動・老歌帶動跳, 高齡者居家自主運動) and three videos (全身伸展操, 下肢肌力訓練, 拍打經絡操).
- **有氧舞蹈 Aerobic dance:** five YouTube Shorts, including 長輩太極舞. YouTube titles were mostly hashtags, so each has a short name; the channel is shown on every card.
- Each video is a picture with a big ▶; the player loads only when tapped (lighter on phones), plays right in the page, and only one plays at a time. "在 YouTube 開啟" opens it in YouTube.
- A safety reminder sits at the top of both pages. Edit the lists in `EXERCISE_VIDEOS` / `DANCE_VIDEOS`.

### 日用品 Daily Supplies shop (wide tile at the bottom of the home screen)

- Search box plus 🎤 voice search in Mandarin (Chrome on Android; needs the https GitHub Pages link)
- Five category tabs that wrap instead of scrolling, so none are hidden
- 常用 / Essentials shows items marked `essential: true` in any category
- Big **＋ 加入 Add** button that turns into a − 2 ＋ quantity stepper
- Cart bar always visible at the bottom with item count and total
- Cart page: change amounts, clear cart, and **確認購買並通知家人 Buy and tell my family** (two taps)
- **Tell the family** (`notify.js`): after a purchase, a page lists the order and one big button per family
  member and channel — **WhatsApp** (`wa.me` link to their number), **Email** (`mailto:`) and **LINE**
  (LINE's share screen, where you pick who). Each opens the app with the message already written; the
  elder taps Send. Buttons are marked "✓ 已開啟" once opened. Recent purchases stay under the empty cart
  so a message can be sent later.
- **家人聯絡方式 Family contacts:** your name plus up to 4 family members (WhatsApp number such as
  0912 345 678, and/or email), checked before saving. Stored on this phone only.
- Sending with no tap at all would need the WhatsApp Business API and a LINE Official Account (both through
  a small server holding secret keys) and an email-sending service — not possible from the page alone.
- **No real ordering or payment.** Prices in `app.js` are sample numbers.
- Products live in the `PRODUCTS` list in `app.js`:

```js
{ id: 'towel', tab: 'bathroom', icon: '🛁', zh: '毛巾', en: 'Towel', price: 120, essential: false, keywords: '浴巾' }
```

### 住 Live / Reside — township picker, map and KindWorld (`volunteer.js`, `live.js`, `account.js`)

- **Volunteers sign up on KindWorld, not in this app.** The old 我需要志工 / 我想當志工 pages (with points, badges, rewards, leaderboard and certificates, `kindness.js`) were removed in December 2026. Their old addresses (`#give`, `#vol…`) now open the home screen.
- **打掃 / 陪伴散步** bookings go to the NGO inbox (`#ngo`); an NGO accepts one and it is published to KindWorld as a mission (township only — the NGO gives volunteers the address). See "Account database, upgrade 2" above and `database/upgrade-3-requests.sql`.
- **租輔具** bookings are saved as before (in KindWorld's `missions` table with `data.source = 'elder-app'` when `config.js` has KindWorld, otherwise on the phone) and listed under 我的預約 / 其他預約.
- **3D map of Hualien:** the township picker (`townGrid` in `volunteer.js`, used by the address steps and 帶我回家) has a 3D map (`hualien-map.js`, three.js 0.160 from jsDelivr) showing all 13 townships as raised blocks with their real borders (`hualien-map-data.js`, generated from the Ministry of the Interior's 鄉鎮市區界線 via `taiwan-atlas`, MIT). Green for the Central Mountain Range, sand for the East Rift Valley, aqua for the coast. Phones without 3D get the same map flat and tilted.
- **Google map for the address** (`address-map.js`): under the address box. Picking a township jumps the map to it; typing the address moves it there. "在 Google 地圖打開" opens the same place in Google Maps.
  - **No key (default):** Google's embeddable map — works right away.
  - **With `GOOGLE_MAPS.key` in `config.js`:** the township is outlined, and **double-tapping the map fills in the street and house number**. Enable "Maps JavaScript API" and "Geocoding API" in Google Cloud, and restrict the key to `https://student135-git.github.io/*`.
- **Hualien only:** the 13 townships of 花蓮縣 north to south (`HL_TOWNS` in `volunteer.js`).
- **KindWorld connection** (`kindworld.js`, `KINDWORLD` in `config.js`): for now our own Supabase project with KindWorld's `users` / `missions` / `legacy_blob` tables (`database/kindworld-tables.sql`), shared with the KindWorld copy in `kindworld-local/` (run `npm --prefix kindworld-local/web run dev`, then open localhost:3000). Swap in the teacher's real KindWorld URL + public key later.
- **Privacy note:** KindWorld's tables let anyone with the public key read and change them (that is how KindWorld's prototype is built). Use test data only there. Lotus is a simple original drawing, not Tzu Chi's logo.

## Security model (account database)

- **Run order in Supabase → SQL Editor:** `database/accounts.sql` (once), then `database/upgrade-2-accounts-ngo.sql`, then `database/upgrade-3-requests.sql`. Upgrades 2 and 3 are safe to run again — re-run both after changing them. Do **not** re-run `accounts.sql` after the upgrades (it would put back the old sign-in function).
- **What the app's public key can do:** only call the functions in those files. It cannot read `elder_accounts`, `elder_sessions`, `elder_requests`, `ngo_missions`, the account-name list (`elder_accounts_list`) or the NGO applications (`ngo_requests`), and it cannot approve NGOs. Passwords are bcrypt; sessions store only a SHA-256 of the token. Every password check is NULL-safe.
- **Who sees an elder's address:** only approved NGOs, in their inbox. Missions sent to KindWorld carry the township only. Bookings made without signing in stay on the phone.
- **Deliberately open:** KindWorld's `users` / `missions` / `legacy_blob` (`database/kindworld-tables.sql`), because KindWorld's prototype works that way — anyone with the key can read and change them. Nothing private goes there.
- **Tests:** `cd database/test && npm install && npm test` runs every SQL file in PGlite (Postgres in Node) and checks 51 rules, including NULL / empty passwords, lockout, private-table access, NGO approval and the booking inbox. Run it after any SQL change.

## Releasing a change

GitHub Pages lets browsers keep files for up to 10 minutes. Every `<script>` and `styles.css` link in
`index.html` ends with `?v=…`; change that value (all of them together) in each release so phones load
the new files as one matching set.

## Put it on GitHub Pages

1. Create a new **public** repository on GitHub (e.g. `elder-app`).
2. Click **Add file → Upload files** and drag in all files:
   every file in this folder except `kindworld-local/` (the list of scripts is in `index.html`).
   Click **Commit changes**.
3. Go to **Settings → Pages**. Under *Build and deployment*, set
   **Source: Deploy from a branch**, **Branch: `main`**, folder **`/ (root)`**, then **Save**.
4. After a minute or two, your app is live at
   `https://<your-username>.github.io/<repo-name>/`
5. Open that link on an Android phone in Chrome → menu ⋮ → **Add to Home screen**.
   (iPhone: Safari → Share → **Add to Home Screen**.)

## Try it on your computer

Just double-click `index.html`. (The home-screen install only works from the GitHub Pages link.)

## Editing the content

All categories and buttons live in the `CATEGORIES` list at the top of `app.js`.
Each button looks like:

```js
{ icon: '💊', zh: '附近藥局', en: 'Nearby pharmacy', href: maps('藥局') }
```

- Add `href` to make it open a link (`tel:0912345678` calls a number).
- Leave out `href` and it shows "Coming soon".
- Add `danger: true` to make it red.
