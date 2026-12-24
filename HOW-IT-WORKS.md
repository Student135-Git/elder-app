# How this app works · 運作方式

Diagrams of how the app runs. (GitHub renders these automatically.)
Details of every file: see `STRUCTURE.md`. Features: see `README.md`.

## 1. Big picture — one page, one router

```mermaid
flowchart TD
    A["index.html<br>(the only page, loads all scripts)"] --> B["app.js<br>renderView() reads the URL hash"]
    B --> C{"#shop · #food-menu · #home · …"}
    C --> D["Render functions in page files<br>daily.js · live.js · events.js · ride.js<br>wisdom.js · fun.js · notify.js · account.js"]
    D --> E["Big-button screens<br>食 衣 住 行 育 樂 + 119"]
    E --> F["🔊 zh-TW voice · A+ text size · dark mode<br>back button · toast messages"]
```

No framework, no build step: every page file registers a render function
(most into `DAILY_PAGES` in daily.js) and `app.js` calls the right one.

## 2. Where data lives

```mermaid
flowchart LR
    subgraph Phone["📱 This phone (localStorage)"]
        W["water cups · walk log<br>medicine · visits · rides<br>event reminders · cart<br>home address · text size"]
    end
    subgraph Supabase["🗄️ Supabase (config.js)"]
        AC["accounts (sign-in)"]
        KW["KindWorld volunteer posts"]
    end
    subgraph GH["🐙 GitHub"]
        EV["events.json<br>refreshed daily by Action"]
    end
    APP["elder-app pages"]
    APP -->|daily-life data stays local| W
    APP -->|"sign-in (accounts.js)"| AC
    APP -->|"volunteer posts (kindworld.js)"| KW
    APP -->|"fetch; offline fallback = events-data.js"| EV
```

The Supabase key in `config.js` is the public anon/publishable key —
Row Level Security in `database/*.sql` is the real security boundary.

## 3. Booking flow (住 — live.js)

```mermaid
flowchart TD
    T["Tap 住 🏠"] --> S{"Service?"}
    S -->|"打掃 / 散步<br>(needs sign-in)"| G["Sign-in gate<br>accounts.js → Supabase"]
    S -->|"租輔具<br>(no sign-in)"| M
    G --> M["3D township map<br>hualien-map.js"]
    M --> AD["Type address → check on Google Maps<br>address-map.js<br>(or 用我現在的位置)"]
    AD --> D2["Date = always TOMORROW"]
    D2 --> TS["Pick time slot<br>grouped 早上/中午/下午/晚上<br>already booked = 已預約"]
    TS --> AG["同意 checkbox"]
    AG --> OK["確認 → booking saved on this phone"]
    OK --> MY["我的預約 lists it · cancel here"]
```

## 4. Ride booking (行 — ride.js)

```mermaid
flowchart TD
    R["Form: taxi or 復康巴士,<br>from / to / date / time"] --> S["送出預約 → trip saved on this phone"]
    S --> L{"通知家人 on?"}
    L -->|yes| LINE["Opens LINE with the trip written out"]
    L -->|no| P
    S --> P["📞 Big button phones the car<br>(the app never books the car itself)"]
```

## 5. Hualien events — daily self-update

```mermaid
flowchart TD
    subgraph Morning["⏰ every day 06:00 Taiwan time"]
        A1["GitHub Action<br>update-events.yml"] --> A2["scripts/update-events.mjs"]
        A2 --> A3["hualien.travel + 文化部 open data<br>+ data/curated-events.json"]
        A3 --> A4["merge duplicates · drop past events"]
        A4 --> A5{"changed?"}
        A5 -->|yes| A6["commit events.json"]
        A5 -->|no| A7["do nothing"]
    end
    A6 --> B1["App fetches events.json"]
    B1 -->|"fetch fails"| B2["built-in fallback events-data.js"]
    B1 --> B3["Filter by township / type<br>past events hidden · dated first"]
    B3 --> B4["提醒我 saves on this phone<br>events within 3 days → 🔔 banner"]
```

## 6. Reminders and notifications

```mermaid
flowchart LR
    N["notify.js<br>(Notification API)"] --> SW["sw.js<br>shows the notification,<br>opens the app on tap"]
    W["daily.js water tracker<br>8 cups · 7 fixed times"] --> N
    E["events.js reminder banner"] -->|saved list, not a notification| U["👤"]
    SW --> U
```

## 7. Accounts and volunteer posts

```mermaid
flowchart TD
    V["Volunteer taps 我想當志工"] --> NG["account.js #ngo<br>volunteer.js"]
    NG --> KW2["kindworld.js → Supabase<br>kindworld tables"]
    E2["Elder signs in for bookings"] --> AC2["accounts.js<br>Supabase accounts<br>(no database? data stays on this phone)"]
```
