# 生活助手 · Daily Life Helper

A simple, large-button web app for older adults, based on the 藥 食 行 育 樂 住 home screen.
Plain HTML/CSS/JavaScript — no build step, no dependencies.

## Look

Clean and flat, inspired by curated.supply: white cards on a soft grey background, round arrow buttons, a date pill with a green dot, outlined pill tabs, one tinted mark per section (colour only helps you recognise it), and a single strong colour, the red 119 emergency button, which stays on the home screen. Greeting with today's date (tap it to hear it). Dark mode follows the phone setting. Section colours live in `COLORS` at the top of `app.js`.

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

- **Home:** six buttons in order — 食 🍴, 衣 👕, 住 🏠, 行 🚗, 育 📖, 樂 🎵 (icon above the name) — and one red **119** button at the bottom that opens the phone dialler with 119 filled in. Everything fits one phone screen. Edit `CATEGORIES` in `app.js`.
- **衣 means daily-use things:** its button is labelled 日用品 and opens the shop directly. 醫藥 is under 育 (`hidden: true` keeps a section without a home button).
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
  - Tested in PGlite (Postgres 17 in Node) with 27 checks; the app flows were tested against `mock.js`.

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

### 住 Live / Reside — volunteer matching (Tzu Chi–inspired theme)

- **我需要志工 (elder side):** big-text form: job type (cooking / cleaning / neighbourhood walk), description, Hualien township + address, start time, hours, 1–6 people (− left, ＋ right), how long to keep the post. Expired posts are deleted automatically.
- **我想當志工 (volunteer side):** sign in, choose your township, see only that township's requests, take a job, tap Finish to earn **30 points per hour**. 中文 / EN toggle.
- **KindWorld features for volunteers** (`kindness.js`, menu on the 我想當志工 page):
  - **我的檔案 Profile & history:** hours, points, jobs done, badges, every finished job and redeemed reward.
  - **徽章 Badges:** 8 badges worked out from what you've done (first job, 3 cooking / cleaning / walks, 10 and 50 hours, 3 townships, 300 points), with progress bars. New ones are announced when you tap Finish.
  - **兌換禮物 Rewards:** spend points on sample rewards (`VOUCHERS`); two taps to confirm, and you get a code. Spending doesn't lower your lifetime points or rank.
  - **排行榜 Leaderboard:** ranked by hours, for your township or all of Hualien. With `config.js` filled in, each volunteer's public totals (name, township, hours, points, badge count — never the password) are shared through KindWorld's `legacy_blob` table, so every phone sees everyone.
  - **證書 Certificates:** Bronze 10 h, Silver 30 h, Gold 50 h, Lotus 100 h (`CERTS`); claim one when you reach the hours.
  - ⚠ Vouchers and certificates are prototype examples, not real coupons or official documents.
- **3D map of Hualien:** above the township buttons, a 3D map (`hualien-map.js`, three.js 0.160 from jsDelivr) shows all 13 townships as raised blocks with their real borders (`hualien-map-data.js`, generated from the Ministry of the Interior's 鄉鎮市區界線 via `taiwan-atlas`, MIT). Colours follow the landform: green for the Central Mountain Range, sand for the East Rift Valley, aqua for the coast. Tap a township on the map or its button — pointing at a button lifts it on the map with a name tag; picking one turns it blue, raises it and zooms in. The map itself stays still (no swaying or turning). Phones without 3D get the same map flat and tilted.
- **Google map for the address** (`address-map.js`): under the address box. Picking a township jumps the map straight to it; typing the address moves it to that spot (after a short pause). "在 Google 地圖打開" opens the same place in Google Maps.
  - **No key (default):** Google's embeddable map — works right away.
  - **With `GOOGLE_MAPS.key` in `config.js`:** the Maps JavaScript API — the township is outlined, and **double-clicking (double-tapping) the map fills in the street and house number** (and switches the township if needed). A single click does nothing, so moving the map never changes the address. If Google knows the street but not the number, the street is filled in and the cursor waits for the number. You can also drag the pin. Enable "Maps JavaScript API" and "Geocoding API" in Google Cloud, and restrict the key to `https://student135-git.github.io/*`. If Google rejects the key, the app falls back to the no-key map.
  - The exact spot (when known) is saved with the request, so volunteers get a **🧭 用 Google 地圖導航** button that opens directions, and elders get **在 Google 地圖看位置**.
- **我需要志工 lists only the signed-in account's posts.** Volunteers see every request under 我想當志工. Until `config.js` is filled in, the app says on these pages that posts stay on this phone.
- **Hualien only:** the place picker lists the 13 townships of 花蓮縣 north to south (`HL_TOWNS` in `volunteer.js`), each with a small north–south marker. Picking one is animated in 3D: tiles rise in like ridges, tilt toward you on hover, and the chosen one lifts and spins forward while the others sink back (switched off with "reduce motion").
- **Sharing through KindWorld:** fill in `config.js` with KindWorld's Supabase URL and *anon* key, and requests are saved to KindWorld's `missions` table, so every phone sees the same list. Each request is shaped like a KindWorld mission (category Community, region EA), so it also shows in the KindWorld app; people who join there count toward the 1–6 places. Our own fields (job type, address, who signed up) are in `data.elderApp`. The code is in `kindworld.js`. With `config.js` empty, everything stays on this phone, as before.
- **Still on each phone:** volunteer accounts and points. Demo requests only appear when `config.js` is empty.
- **Privacy note:** KindWorld's database currently lets anyone with the public key read and change missions, which includes elders' addresses. Fine for a class demo; lock it down before real use. Lotus is a simple original drawing, not Tzu Chi's logo.

## Releasing a change

GitHub Pages lets browsers keep files for up to 10 minutes. Every `<script>` and `styles.css` link in
`index.html` ends with `?v=…`; change that value (all of them together) in each release so phones load
the new files as one matching set.

## Put it on GitHub Pages

1. Create a new **public** repository on GitHub (e.g. `elder-app`).
2. Click **Add file → Upload files** and drag in all files:
   `index.html`, `styles.css`, `app.js`, `volunteer.js`, `kindness.js`, `hualien-map.js`, `hualien-map-data.js`, `address-map.js`, `config.js`, `kindworld.js`, `manifest.webmanifest`, `icon.svg`, `README.md`.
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
