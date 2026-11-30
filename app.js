'use strict';

/* =========================================================
   CONTENT — edit these lists to change the app.
   - Items with `href` open a link (tel: for phone, maps, etc.)
   - Items without `href` show "Coming soon" for now.
   ========================================================= */
const maps = (q) => 'https://www.google.com/maps/search/' + encodeURIComponent(q);

// The six home buttons, in order: 食 衣 住 行 育 樂. `icon` sits above the character.
// `hidden: true` keeps a section reachable by link without a home button.
const CATEGORIES = [
  {
    id: 'food', char: '食', icon: '🍴', zh: '飲食', en: 'Food',
    items: [
      { icon: '🍱', zh: '今日菜單', en: "Today's meals", href: '#food-menu' },
      { icon: '🍜', zh: '附近餐廳', en: 'Nearby restaurants', href: maps('餐廳') },
      { icon: '💧', zh: '喝水提醒', en: 'Drink-water reminder', href: '#food-water' },
    ],
  },
  // 衣 stands for daily-use things here: it opens the 日用品 shop directly.
  { id: 'clothes', char: '衣', icon: '👕', zh: '日用品', en: 'Daily supplies', href: '#shop' },
  // 住 has its own page (live.js): 打掃, 租輔具, 陪伴散步, 煮菜.
  { id: 'home', char: '住', icon: '🏠', zh: '居家', en: 'Live / Reside' },
  {
    id: 'transport', char: '行', icon: '🚗', zh: '交通', en: 'Transportation',
    items: [
      { icon: '🚖', zh: '預約交通', en: 'Book a ride', href: '#go-ride' },
      { icon: '🚕', zh: '附近計程車', en: 'Taxis nearby', href: maps('計程車') },
      { icon: '🚌', zh: '附近公車站', en: 'Nearby bus stops', href: maps('公車站') },
      { icon: '🏠', zh: '帶我回家', en: 'Take me home', href: '#go-home' },
    ],
  },
  {
    id: 'body', char: '育', icon: '📖', zh: '健身與學習', en: 'Body / Education',
    items: [
      { icon: '🤸', zh: '每日伸展', en: 'Daily stretching', href: '#fun-exercise' },
      { icon: '🚶', zh: '散步紀錄', en: 'Walking log', href: '#body-walk' },
      { icon: '📚', zh: '健康知識', en: 'Health tips', href: '#body-tips' },
      { icon: '💊', zh: '醫藥', en: 'Medicine', href: '#medicine' },
    ],
  },
  {
    id: 'fun', char: '樂', icon: '🎵', zh: '娛樂', en: 'Entertainment',
    items: [
      { icon: '🎪', zh: '花蓮活動', en: 'Hualien events', href: '#fun-events' },
      { icon: '🪷', zh: '每日智慧語', en: 'Daily wise words', href: '#fun-wise' },
      { icon: '🌿', zh: '健康運動', en: 'Healthy exercise', href: '#fun-exercise' },
      { icon: '💃', zh: '有氧舞蹈', en: 'Aerobic dance', href: '#fun-dance' },
      { icon: '🎵', zh: '聽音樂', en: 'Music', href: '#fun-music' },
      { icon: '🧩', zh: '動腦遊戲', en: 'Brain games', href: '#fun-games' },
    ],
  },
  {
    id: 'medicine', char: '藥', icon: '💊', zh: '醫藥', en: 'Medicine', hidden: true,
    items: [
      { icon: '⏰', zh: '吃藥提醒', en: 'Medication reminder', href: '#med-pills' },
      { icon: '🏥', zh: '看診預約', en: 'My appointments', href: '#med-visits' },
      { icon: '💊', zh: '附近藥局', en: 'Nearby pharmacy', href: maps('藥局') },
      { icon: '🚑', zh: '緊急求救 119', en: 'Emergency call', href: 'tel:119', danger: true },
    ],
  },
];

/* ----- Shop: tabs and products -----
   `essential: true` also puts a product in the 常用 / Essentials tab.
   `keywords` are extra words that search will match.
   ⚠ Prices are SAMPLE numbers for testing — replace with real ones. */
const SHOP_TABS = [
  { id: 'medicine', icon: '💊', zh: '藥品', en: 'Medicine' },
  { id: 'bathroom', icon: '🛁', zh: '衛浴', en: 'Bathroom' },
  { id: 'kitchen', icon: '🍳', zh: '廚房', en: 'Kitchen' },
  { id: 'living', icon: '🛋️', zh: '客廳', en: 'Living Room' },
  { id: 'care', icon: '🧓', zh: '照護', en: 'Care' },
  { id: 'essentials', icon: '⭐', zh: '常用', en: 'Essentials' },
];

const PRODUCTS = [
  { id: 'mask', tab: 'medicine', icon: '😷', zh: '口罩', en: 'Face masks', price: 120, essential: true },
  { id: 'bandage', tab: 'medicine', icon: '🩹', zh: 'OK繃', en: 'Bandages', price: 60, keywords: '繃帶 bandaid' },
  { id: 'thermometer', tab: 'medicine', icon: '🌡️', zh: '體溫計', en: 'Thermometer', price: 350, keywords: '溫度計 發燒' },
  { id: 'pillbox', tab: 'medicine', icon: '💊', zh: '藥盒', en: 'Pill organizer', price: 80 },
  { id: 'alcohol', tab: 'medicine', icon: '🧴', zh: '酒精', en: 'Rubbing alcohol spray', price: 75, essential: true, keywords: '消毒 alcohol 噴霧' },
  { id: 'painpatch', tab: 'medicine', icon: '🩹', zh: '痠痛貼布', en: 'Pain relief patches', price: 150, keywords: '酸痛 貼布 肩膀 腰' },
  { id: 'gauze', tab: 'medicine', icon: '🩹', zh: '紗布', en: 'Gauze pads', price: 45, keywords: '傷口' },
  { id: 'cottonswab', tab: 'medicine', icon: '🪶', zh: '棉花棒', en: 'Cotton swabs', price: 35, keywords: '棉棒' },
  { id: 'bpmonitor', tab: 'medicine', icon: '🩺', zh: '血壓計', en: 'Blood pressure monitor', price: 1290, keywords: '量血壓 血壓' },
  { id: 'glucose', tab: 'medicine', icon: '🩸', zh: '血糖試紙', en: 'Blood sugar test strips', price: 650, keywords: '血糖 糖尿病' },

  { id: 'toiletpaper', tab: 'bathroom', icon: '🧻', zh: '衛生紙', en: 'Toilet paper', price: 199, essential: true, keywords: '廁所 tissue toilet' },
  { id: 'shampoo', tab: 'bathroom', icon: '🧴', zh: '洗髮精', en: 'Shampoo', price: 150, keywords: '洗頭' },
  { id: 'toothpaste', tab: 'bathroom', icon: '🪥', zh: '牙膏', en: 'Toothpaste', price: 89, essential: true, keywords: '牙刷 刷牙' },
  { id: 'towel', tab: 'bathroom', icon: '🛁', zh: '毛巾', en: 'Towel', price: 120 },
  { id: 'soap', tab: 'bathroom', icon: '🧼', zh: '沐浴乳', en: 'Body wash', price: 129, keywords: '肥皂 洗澡 soap' },
  { id: 'toothbrush', tab: 'bathroom', icon: '🪥', zh: '牙刷', en: 'Toothbrush', price: 59, keywords: '刷牙 軟毛' },
  { id: 'denture', tab: 'bathroom', icon: '🦷', zh: '假牙清潔錠', en: 'Denture cleaning tablets', price: 199, keywords: '假牙 活動假牙' },
  { id: 'lotion', tab: 'bathroom', icon: '🧴', zh: '乳液', en: 'Body lotion', price: 169, keywords: '保濕 皮膚乾 乾癢' },
  { id: 'razor', tab: 'bathroom', icon: '🪒', zh: '刮鬍刀', en: 'Razor', price: 99, keywords: '鬍子' },
  { id: 'bathmat', tab: 'bathroom', icon: '🟫', zh: '防滑墊', en: 'Non-slip bath mat', price: 250, keywords: '浴室 滑倒 跌倒' },

  { id: 'dishsoap', tab: 'kitchen', icon: '🧽', zh: '洗碗精', en: 'Dish soap', price: 79, keywords: '洗碗' },
  { id: 'trashbags', tab: 'kitchen', icon: '🗑️', zh: '垃圾袋', en: 'Trash bags', price: 99, essential: true, keywords: '垃圾' },
  { id: 'rice', tab: 'kitchen', icon: '🍚', zh: '白米', en: 'Rice', price: 280, essential: true, keywords: '米' },
  { id: 'salt', tab: 'kitchen', icon: '🧂', zh: '鹽', en: 'Salt', price: 25 },
  { id: 'eggs', tab: 'kitchen', icon: '🥚', zh: '雞蛋', en: 'Eggs (10)', price: 75, essential: true, keywords: '蛋' },
  { id: 'oil', tab: 'kitchen', icon: '🫗', zh: '食用油', en: 'Cooking oil', price: 189, keywords: '油 沙拉油' },
  { id: 'soysauce', tab: 'kitchen', icon: '🥢', zh: '醬油', en: 'Soy sauce', price: 85, keywords: '醬料' },
  { id: 'oats', tab: 'kitchen', icon: '🥣', zh: '燕麥片', en: 'Rolled oats', price: 129, keywords: '燕麥 早餐' },
  { id: 'milkpowder', tab: 'kitchen', icon: '🥛', zh: '高鈣奶粉', en: 'High-calcium milk powder', price: 399, keywords: '奶粉 牛奶 鈣' },
  { id: 'tea', tab: 'kitchen', icon: '🍵', zh: '茶包', en: 'Tea bags', price: 99, keywords: '茶 烏龍' },
  { id: 'wrap', tab: 'kitchen', icon: '🎞️', zh: '保鮮膜', en: 'Cling wrap', price: 69, keywords: '保鮮' },
  { id: 'water', tab: 'kitchen', icon: '💧', zh: '瓶裝水', en: 'Bottled water (24)', price: 199, keywords: '水 礦泉水' },

  { id: 'tissues', tab: 'living', icon: '🤧', zh: '面紙', en: 'Facial tissues', price: 159, keywords: '衛生紙 tissue' },
  { id: 'batteries', tab: 'living', icon: '🔋', zh: '電池', en: 'Batteries', price: 120 },
  { id: 'bulb', tab: 'living', icon: '💡', zh: '燈泡', en: 'Light bulb', price: 90, keywords: '電燈' },
  { id: 'repellent', tab: 'living', icon: '🦟', zh: '防蚊液', en: 'Insect repellent', price: 180, keywords: '蚊子 mosquito' },
  { id: 'detergent', tab: 'living', icon: '🧺', zh: '洗衣精', en: 'Laundry detergent', price: 199, essential: true, keywords: '洗衣 衣服' },
  { id: 'hangers', tab: 'living', icon: '👕', zh: '衣架', en: 'Clothes hangers', price: 89, keywords: '曬衣' },
  { id: 'cloth', tab: 'living', icon: '🧽', zh: '抹布', en: 'Cleaning cloths', price: 59, keywords: '擦 清潔' },
  { id: 'torch', tab: 'living', icon: '🔦', zh: '手電筒', en: 'Flashlight', price: 249, keywords: '停電 地震 照明' },
  { id: 'powerstrip', tab: 'living', icon: '🔌', zh: '延長線', en: 'Power strip', price: 320, keywords: '插座 插頭' },
  { id: 'magnifier', tab: 'living', icon: '🔍', zh: '放大鏡', en: 'Magnifying glass', price: 150, keywords: '看字 看不清楚' },

  { id: 'diapers', tab: 'care', icon: '🩲', zh: '成人紙尿褲', en: 'Adult diapers', price: 499, keywords: '尿布 紙尿布 復健褲' },
  { id: 'underpad', tab: 'care', icon: '🛏️', zh: '看護墊', en: 'Bed pads', price: 299, keywords: '護墊 床墊' },
  { id: 'wipes', tab: 'care', icon: '🧻', zh: '濕紙巾', en: 'Wet wipes', price: 79, essential: true, keywords: '濕巾' },
  { id: 'readingglasses', tab: 'care', icon: '👓', zh: '老花眼鏡', en: 'Reading glasses', price: 299, keywords: '眼鏡 老花' },
  { id: 'kneebrace', tab: 'care', icon: '🦵', zh: '護膝', en: 'Knee support', price: 350, keywords: '膝蓋 痛' },
  { id: 'socks', tab: 'care', icon: '🧦', zh: '防滑襪', en: 'Non-slip socks', price: 120, keywords: '襪子 保暖 跌倒' },
  { id: 'heatpack', tab: 'care', icon: '♨️', zh: '暖暖包', en: 'Hand warmers', price: 99, keywords: '保暖 冬天 冷' },
  { id: 'cane-tip', tab: 'care', icon: '🦯', zh: '拐杖腳套', en: 'Walking-stick tips', price: 80, keywords: '拐杖 防滑' },
];

// One colour per section (white text passes contrast on all of them).
const COLORS = {
  medicine: '#0F766E', food: '#C2410C', clothes: '#0E7490', transport: '#1F5FBF',
  body: '#6B46C1', tc: '#1D6FB8', fun: '#BE185D', home: '#8A5A2B',
  shop: '#1E293B', cart: '#1E293B',
};

const HOME_TITLE = '生活助手';
const SIZES = ['112.5%', '135%', '160%']; // normal, large, extra large

/* ===== Settings and cart (saved on this phone only) ===== */
const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  },
};

const settings = {
  size: Math.min(Number(store.get('size', 0)) || 0, SIZES.length - 1),
  voice: store.get('voice', true),
};

let cart = store.get('cart', {});
if (!cart || typeof cart !== 'object' || Array.isArray(cart)) cart = {};
let shopTab = store.get('shopTab', 'bathroom');
if (!SHOP_TABS.some((t) => t.id === shopTab)) shopTab = 'bathroom';
let shopQuery = '';

/* ===== Elements ===== */
const app = document.getElementById('app');
const titleEl = document.getElementById('title');
const backBtn = document.getElementById('backBtn');
const sizeBtn = document.getElementById('sizeBtn');
const voiceBtn = document.getElementById('voiceBtn');
const toastEl = document.getElementById('toast');
const canSpeak = 'speechSynthesis' in window;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

/* ===== Text size ===== */
function applySize() {
  document.documentElement.style.fontSize = SIZES[settings.size];
  const atMax = settings.size === SIZES.length - 1;
  sizeBtn.textContent = atMax ? 'A−' : 'A+';
  sizeBtn.setAttribute('aria-label', atMax ? '字體恢復 Reset text size' : '放大字體 Larger text');
}

sizeBtn.addEventListener('click', () => {
  settings.size = (settings.size + 1) % SIZES.length;
  store.set('size', settings.size);
  applySize();
});

/* ===== Read-aloud (Mandarin, Taiwan) ===== */
function applyVoice() {
  voiceBtn.hidden = !canSpeak;
  voiceBtn.textContent = settings.voice ? '🔊' : '🔇';
  voiceBtn.setAttribute('aria-pressed', String(settings.voice));
  voiceBtn.setAttribute('aria-label', settings.voice ? '語音開啟 Voice on' : '語音關閉 Voice off');
}

function say(text) {
  if (!canSpeak || !settings.voice) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-TW';
  u.rate = 0.85; // a little slower than default
  speechSynthesis.speak(u);
}

voiceBtn.addEventListener('click', () => {
  settings.voice = !settings.voice;
  store.set('voice', settings.voice);
  applyVoice();
  if (settings.voice) say('語音開啟');
  else if (canSpeak) speechSynthesis.cancel();
});

/* ===== Toast ===== */
let toastTimer;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

/* ===== Shared helpers ===== */
function setHeader(title, showBack, view, colorId) {
  document.title = title === HOME_TITLE ? HOME_TITLE : `${title} · ${HOME_TITLE}`;
  titleEl.textContent = title;
  backBtn.hidden = !showBack;
  document.body.dataset.view = view;
  delete titleEl.dataset.say;
  document.body.style.setProperty('--c', COLORS[colorId] || COLORS.shop);
}

function pageHead(mark, zh, en) {
  return `<header class="page-head">
    <span class="head-mark" aria-hidden="true">${mark}</span>
    <div aria-hidden="true"><p class="head-zh">${zh}</p><p class="head-en" lang="en">${en}</p></div>
  </header>`;
}

const findProduct = (id) => PRODUCTS.find((p) => p.id === id);

function cartItems() {
  return Object.entries(cart)
    .map(([id, qty]) => ({ p: findProduct(id), qty }))
    .filter((x) => x.p && x.qty > 0);
}

function cartSummary() {
  return cartItems().reduce((s, { p, qty }) => ({
    count: s.count + qty,
    total: s.total + qty * p.price,
  }), { count: 0, total: 0 });
}

/* ===== Home ===== */
let introDone = false;

function greeting() {
  const h = new Date().getHours();
  return h < 5 || h >= 18 ? '晚安' : h < 11 ? '早安' : '午安';
}

const todOf = (hi) => ({ '早安': 'morning', '午安': 'noon' })[hi] || 'evening';

function todayText() {
  try {
    return new Intl.DateTimeFormat('zh-TW', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());
  } catch { return ''; }
}

// 24-hour time, e.g. 21:48. Read aloud as 21點48分.
function clockParts(d = new Date()) {
  const h = d.getHours(), m = d.getMinutes();
  const hh = String(h).padStart(2, '0'), mm = String(m).padStart(2, '0');
  return { key: `${hh}:${mm}`, time: `${hh}:${mm}`, spoken: `${h}點${m === 0 ? '整' : m + '分'}` };
}

function tickClock() {
  const el = document.getElementById('clock');
  if (!el) return;
  const c = clockParts();
  if (el.dataset.t === c.key) return;
  el.dataset.t = c.key;
  el.textContent = c.time;
  const hi = greeting();
  const big = titleEl.querySelector('.hello-big');
  if (big && big.textContent !== hi) { big.textContent = hi; document.body.dataset.tod = todOf(hi); }
  titleEl.dataset.say = `${hi}，現在${c.spoken}，今天是${todayText()}`;
}
setInterval(tickClock, 1000);

function renderHome() {
  setHeader(HOME_TITLE, false, 'home', 'shop');
  app.className = 'is-home' + (introDone ? '' : ' intro');
  introDone = true;
  const hi = greeting();
  const date = todayText();
  const c = clockParts();
  titleEl.innerHTML = `<span class="hello-row"><span class="hello-big">${hi}</span><span class="hello-clock" id="clock" data-t="${c.key}">${c.time}</span></span><span class="hello-date">${date}</span>`;
  titleEl.dataset.say = `${hi}，現在${c.spoken}，今天是${date}`;
  app.innerHTML = `
    ${homeNotice()}
    <nav class="grid" aria-label="主選單 Main menu">
      ${CATEGORIES.filter((c) => !c.hidden).map((c, i) => `
        <a class="tile" style="--c:${COLORS[c.id]};--i:${i}"
           href="${c.href || '#' + c.id}" data-say="${c.zh}" aria-label="${c.zh} ${c.en}">
          <span class="tile-icon" aria-hidden="true">${c.icon}</span>
          <span class="tile-label" aria-hidden="true">
            <span>${c.zh}</span>
            <span class="en" lang="en">${c.en}</span>
          </span>
        </a>`).join('')}
    </nav>
    <a class="sos" href="tel:119" data-say="緊急求救 一一九" aria-label="緊急求救，撥打 119 Emergency, call 119">
      <span class="sos-icon" aria-hidden="true">🚑</span>
      <span class="sos-num">119</span>
      <span class="sos-text"><span>緊急求救</span><span class="en" lang="en">Emergency call</span></span>
    </a>
    <p class="home-foot">
      <a href="#account" data-say="我的帳號">👤 ${typeof sessionName === 'function' && sessionName() ? esc(sessionName()) : '我的帳號'} <span lang="en">${typeof sessionName === 'function' && sessionName() ? 'Account' : 'Sign in'}</span></a>
      <a href="#ngo" data-say="NGO">🏢 NGO</a>
      <a href="#terms">📜 使用條款 <span lang="en">Terms</span></a>
    </p>`;
}

/* ===== Category pages (藥 食 行 育 樂 住) ===== */
function actionHTML(item) {
  const cls = 'action' + (item.danger ? ' danger' : '');
  const inner = `
    <span class="action-icon" aria-hidden="true">${item.icon}</span>
    <span class="action-text">
      <span>${item.zh}</span>
      <span class="en" lang="en">${item.en}</span>
    </span>`;
  if (item.href) {
    const external = item.href.startsWith('http');
    return `<a class="${cls}" href="${item.href}" data-say="${item.zh}"${external ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>`;
  }
  return `<button type="button" class="${cls}" data-say="${item.zh}" data-soon>${inner}</button>`;
}

function renderCategory(cat) {
  setHeader(cat.zh, true, 'cat', cat.id);
  app.className = '';
  app.innerHTML = `
    ${pageHead(cat.char, cat.zh, cat.en)}
    <ul class="actions">
      ${cat.items.map((it) => `<li>${actionHTML(it)}</li>`).join('')}
    </ul>`;
  titleEl.focus({ preventScroll: true });
}

/* ===== Shop (日用品) ===== */
function stepperHTML(p, qty) {
  return `
    <div class="stepper" role="group" aria-label="${p.zh} 數量 quantity">
      <button type="button" data-dec="${p.id}" aria-label="減少 ${p.zh} Less">−</button>
      <span class="qty">${qty}</span>
      <button type="button" data-inc="${p.id}" aria-label="增加 ${p.zh} More">＋</button>
    </div>`;
}

function productCard(p) {
  const qty = cart[p.id] || 0;
  return `
    <li class="product">
      <span class="product-icon" aria-hidden="true">${p.icon}</span>
      <span class="product-name">${p.zh}</span>
      <span class="en" lang="en">${p.en}</span>
      <span class="price">NT$ ${p.price}</span>
      ${qty
        ? stepperHTML(p, qty)
        : `<button type="button" class="add-btn" data-add="${p.id}" aria-label="加入 ${p.zh} Add to cart">＋ 加入 <span lang="en">Add</span></button>`}
    </li>`;
}

function visibleProducts() {
  const q = shopQuery.trim().toLowerCase();
  if (q) {
    return PRODUCTS.filter((p) =>
      `${p.zh} ${p.en} ${p.keywords || ''}`.toLowerCase().includes(q));
  }
  if (shopTab === 'essentials') return PRODUCTS.filter((p) => p.essential);
  return PRODUCTS.filter((p) => p.tab === shopTab);
}

function renderShop() {
  setHeader('日用品', true, 'shop', 'shop');
  app.className = '';
  app.innerHTML = `
    <div class="shop">
      ${pageHead('用', '日用品', 'Daily Supplies')}
      <div class="search" role="search">
        <label for="q" class="sr-only">搜尋商品 Search products</label>
        <input id="q" type="search" placeholder="🔍 搜尋 Search" autocomplete="off" enterkeyhint="search">
        ${Recognition ? '<button id="micBtn" class="chip mic" type="button" aria-label="語音搜尋 Voice search">🎤</button>' : ''}
      </div>
      <div id="tabs" class="tabs" aria-label="分類 Categories"></div>
      <h2 id="resultsTitle" class="results-title" hidden></h2>
      <ul id="products" class="products"></ul>
      <a id="cartBar" class="cart-bar" href="#cart"></a>
    </div>`;

  const input = document.getElementById('q');
  input.value = shopQuery;
  input.addEventListener('input', () => { shopQuery = input.value; renderProducts(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); }); // closes keyboard

  renderProducts();
  updateCartBar();
  titleEl.focus({ preventScroll: true });
}

function renderProducts() {
  const searching = shopQuery.trim() !== '';
  document.getElementById('tabs').innerHTML = SHOP_TABS.map((t) => `
    <button type="button" class="tab" data-tab="${t.id}" data-say="${t.zh}"
      aria-pressed="${!searching && t.id === shopTab}">
      <span class="tab-icon" aria-hidden="true">${t.icon}</span><span>${t.zh}</span> <span class="en" lang="en">${t.en}</span>
    </button>`).join('');

  const list = visibleProducts();
  const title = document.getElementById('resultsTitle');
  title.hidden = !searching;
  if (searching) title.textContent = `「${shopQuery.trim()}」 ${list.length} 項 results`;

  document.getElementById('products').innerHTML = list.length
    ? list.map(productCard).join('')
    : '<li class="empty-msg">找不到商品<br><span class="en" lang="en">Nothing found</span></li>';
}

function updateCartBar(bump = false) {
  const bar = document.getElementById('cartBar');
  if (!bar) return;
  if (bump) { bar.classList.remove('bump'); void bar.offsetWidth; bar.classList.add('bump'); }
  const { count, total } = cartSummary();
  bar.classList.toggle('empty', count === 0);
  bar.dataset.say = count ? `購物車 ${count} 件` : '購物車是空的';
  bar.innerHTML = count
    ? `<span><span class="nw">🛒 購物車</span> <span class="nw">${count} 件</span><br><span class="en" lang="en">View cart</span></span><span>NT$ ${total} →</span>`
    : '<span><span class="nw">🛒 購物車是空的</span><br><span class="en" lang="en">Cart is empty</span></span>';
}

function selectTab(id) {
  shopTab = id;
  store.set('shopTab', id);
  shopQuery = '';
  const input = document.getElementById('q');
  if (input) input.value = '';
  renderProducts();
  const ul = document.getElementById('products');
  ul.classList.remove('swap'); void ul.offsetWidth; ul.classList.add('swap');
}

let listening = null;
function listen() {
  if (!Recognition) return;
  if (listening) { listening.abort(); return; }
  const micBtn = document.getElementById('micBtn');
  const r = new Recognition();
  r.lang = 'zh-TW';
  r.interimResults = false;
  r.maxAlternatives = 1;
  r.onresult = (e) => {
    const text = e.results[0][0].transcript.replace(/[。，,.!?！？]/g, '').trim();
    const input = document.getElementById('q');
    if (input) input.value = text;
    shopQuery = text;
    if (currentView() === 'shop') renderProducts();
  };
  r.onerror = (e) => {
    if (e.error !== 'aborted') showToast('聽不清楚，請再試一次\nPlease try again');
  };
  r.onend = () => {
    listening = null;
    if (micBtn) micBtn.classList.remove('listening');
  };
  try {
    if (canSpeak) speechSynthesis.cancel();
    r.start();
    listening = r;
    if (micBtn) micBtn.classList.add('listening');
    showToast('請說出商品名稱\nSay a product name');
  } catch {
    showToast('無法使用麥克風\nMicrophone not available');
  }
}

function changeQty(id, delta) {
  const p = findProduct(id);
  if (!p) return;
  const next = Math.max(0, (cart[id] || 0) + delta);
  if (next) cart[id] = next; else delete cart[id];
  store.set('cart', cart);

  if (delta > 0 && next === 1) { showToast(`已加入 ${p.zh}\nAdded to cart`); say(`已加入${p.zh}`); }
  else if (next === 0) { showToast(`已移除 ${p.zh}\nRemoved`); say(`已移除${p.zh}`); }
  else say(`${p.zh} ${next}`);

  // Re-draw only what changed, then keep keyboard focus on the same product.
  const view = currentView();
  if (view === 'cart') renderCart();
  else if (view === 'shop') { renderProducts(); updateCartBar(true); }
  const el = document.querySelector(`[data-inc="${id}"]`) || document.querySelector(`[data-add="${id}"]`);
  if (el) {
    el.focus({ preventScroll: true });
    const st = el.closest('.stepper');
    if (st) {
      if (delta > 0 && next === 1) st.classList.add('appear');
      else { const q = st.querySelector('.qty'); if (q) q.classList.add('pop'); }
    }
  }
}

/* ===== Cart ===== */
function renderCart() {
  setHeader('購物車', true, 'cart', 'cart');
  app.className = '';
  const items = cartItems();

  if (!items.length) {
    app.innerHTML = `
      ${pageHead('🛒', '購物車', 'Your cart')}
      <section class="cart-empty">
        <p class="empty-zh">購物車是空的</p>
        <p class="en" lang="en">Your cart is empty</p>
        <a class="action primary" href="#shop" data-say="去選購">
          <span class="action-icon" aria-hidden="true">🛍️</span>
          <span class="action-text"><span>去選購</span><span class="en" lang="en">Go shopping</span></span>
        </a>
      </section>
      ${recentOrdersHTML()}`;
    return;
  }

  const { total } = cartSummary();
  app.innerHTML = `
    ${pageHead('🛒', '購物車', 'Your cart')}
    <ul class="cart-list">
      ${items.map(({ p, qty }) => `
        <li class="cart-item">
          <span class="product-icon" aria-hidden="true">${p.icon}</span>
          <span class="cart-item-text">
            <span class="product-name">${p.zh}</span>
            <span class="en" lang="en">${p.en}</span>
            <span class="price">NT$ ${p.price * qty}</span>
          </span>
          ${stepperHTML(p, qty)}
        </li>`).join('')}
    </ul>
    <p class="cart-total"><span>合計 <span class="en" lang="en">Total</span></span><span>NT$ ${total}</span></p>
    <div class="cart-actions">
      <button type="button" class="action primary" data-buy data-say="確認購買並通知家人">
        <span class="action-icon" aria-hidden="true">✅</span>
        <span class="action-text"><span>確認購買並通知家人</span><span class="en" lang="en">Buy and tell my family</span></span>
      </button>
      <a class="action" href="#family" data-say="家人聯絡方式">
        <span class="action-icon" aria-hidden="true">👨‍👩‍👧</span>
        <span class="action-text"><span>家人聯絡方式</span><span class="en" lang="en">Family contacts</span></span>
      </a>
      <button type="button" class="action" data-clear>
        <span class="action-icon" aria-hidden="true">🗑️</span>
        <span class="action-text"><span>清空購物車</span><span class="en" lang="en">Clear cart</span></span>
      </button>
    </div>
    <p class="note">不會真的付款。確認後，可以用 WhatsApp、LINE 或 Email 告訴家人。<br><span lang="en">Nothing is paid. After you confirm, tell your family on WhatsApp, LINE or email.</span></p>`;
}

// Two taps instead of a pop-up: the first tap asks, the second clears.
let clearTimer;
function clearCart(btn) {
  if (btn && !btn.classList.contains('armed')) {
    btn.classList.add('armed', 'danger');
    btn.querySelector('.action-text').innerHTML = '<span>再按一次，確定清空</span><span class="en" lang="en">Tap again to clear</span>';
    clearTimeout(clearTimer);
    clearTimer = setTimeout(() => { if (currentView() === 'cart') renderCart(); }, 4000);
    return;
  }
  clearTimeout(clearTimer);
  cart = {};
  store.set('cart', cart);
  renderCart();
  showToast('購物車已清空\nCart cleared');
}

/* ===== Navigation =====
   Each in-app step is a real history entry, so the phone's Back button
   and the on-screen ← 返回 button behave the same way. */
function currentView() {
  return decodeURIComponent(location.hash.slice(1));
}

function parentOf(view) {
  if (view === 'medicine') return '#body';
  if (view.startsWith('home-')) return '#home';
  if (view === 'cart' || view === 'order') return '#shop';
  if (view === 'family') return '#cart';
  if (view.startsWith('fun-')) return '#fun';
  if (view.startsWith('food-')) return '#food';
  if (view.startsWith('go-')) return '#transport';
  if (view.startsWith('body-')) return '#body';
  if (view.startsWith('med-')) return '#medicine';
  if (view === 'give' || view === 'vol') return '#home';
  if (view === 'give-new' || view === 'give-done') return '#give';
  if (view.startsWith('vol-')) return '#vol'; // my jobs, profile, badges, rewards, leaderboard, certificates
  return '';
}

let booted = false;
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function renderView() {
  const view = currentView();
  if (view !== 'family') familyDraft = null; // leaving the contacts page drops unsaved edits
  if (view === 'shop') renderShop();
  else if (view === 'cart') renderCart();
  else if (view === 'order') renderOrder();
  else if (view === 'family') renderFamily();
  else if (view === 'fun-exercise') renderVideoPage('exercise');
  else if (view === 'fun-dance') renderVideoPage('dance');
  else if (view === 'fun-events') renderEvents();
  else if (view === 'terms') renderTerms();
  else if (view === 'account') renderAccount();
  else if (view === 'ngo') renderNgo();
  else if (DAILY_PAGES[view]) DAILY_PAGES[view]();
  else if (view === 'give') renderGive();
  else if (view === 'give-new') renderGiveNew();
  else if (view === 'give-done') renderGiveDone();
  else if (view === 'vol') renderVol();
  else if (view === 'vol-mine') renderMine();
  else if (view === 'vol-me') renderProfile();
  else if (view === 'vol-badges') renderBadges();
  else if (view === 'vol-shop') renderRewards();
  else if (view === 'vol-rank') renderRank();
  else if (view === 'vol-cert') renderCerts();
  else if (view === 'home') renderLive();
  else if (/^home-(clean|walk|rent)$/.test(view)) renderBook(view.slice(5));
  else if (view === 'home-aids') renderAids();
  else {
    const cat = CATEGORIES.find((c) => c.id === view && c.items);
    if (cat) renderCategory(cat); else renderHome();
  }
  window.scrollTo(0, 0);
}

// dir: 'fwd' slides the new page in from the right, 'back' from the left.
function route(dir = 'fwd') {
  if (listening) listening.abort();
  if (!booted || reduceMotion()) { booted = true; renderView(); return; }
  document.documentElement.dataset.nav = dir;
  if (document.startViewTransition) {
    // The animation waits for the screen to draw. If it hasn't started soon
    // (app in the background, a paused screen), show the new page without it.
    let shown = false;
    const show = () => { if (!shown) { shown = true; renderView(); } };
    const t = document.startViewTransition(show);
    setTimeout(() => { if (!shown) { show(); t.skipTransition(); } }, 400);
    // A new page change can cut the animation short; the page still renders, so ignore that.
    t.ready.catch(() => {});
    t.updateCallbackDone.catch(() => {});
    t.finished.catch(() => {});
  } else {
    renderView();
    app.classList.add(dir === 'back' ? 'enter-back' : 'enter');
  }
}

function go(hash) {
  const depth = (history.state && history.state.depth) || 0;
  const url = hash && hash !== '#' ? hash : location.pathname + location.search;
  history.pushState({ depth: depth + 1 }, '', url);
  route('fwd');
}

backBtn.addEventListener('click', () => {
  if (history.state && history.state.depth > 0) {
    history.back();
  } else {
    const parent = parentOf(currentView());
    history.replaceState({ depth: 0 }, '', parent || location.pathname + location.search);
    route('back');
  }
});

window.addEventListener('popstate', () => route('back'));

document.addEventListener('click', (e) => {
  const t = e.target;
  const sayEl = t.closest('[data-say]');
  if (sayEl) say(sayEl.dataset.say);

  const link = t.closest('a[href^="#"]');
  if (link) { e.preventDefault(); go(link.getAttribute('href')); return; }

  const el = t.closest('[data-soon],[data-tab],[data-add],[data-inc],[data-dec],[data-clear],#micBtn');
  if (!el) return;
  const d = el.dataset;
  if ('soon' in d) showToast('此功能即將推出\nComing soon');
  else if (d.tab) selectTab(d.tab);
  else if (d.add) changeQty(d.add, +1);
  else if (d.inc) changeQty(d.inc, +1);
  else if (d.dec) changeQty(d.dec, -1);
  else if ('clear' in d) clearCart(el);
  else if (el.id === 'micBtn') listen();
});

/* ===== Start ===== */
document.body.dataset.tod = todOf(greeting());
applySize();
applyVoice();
history.replaceState({ depth: 0 }, '', location.href);
route();
