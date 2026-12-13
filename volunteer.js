'use strict';

/* =========================================================
   Shared by 居家, 我的帳號 and NGO: Hualien townships, sign-in,
   the account on this phone, the 3D township picker, and the
   copy of 居家 device-rental bookings kept in KindWorld.
   (The old 我需要志工 / 我想當志工 pages were removed: volunteers
   now sign up on KindWorld, and NGOs handle 居家 bookings.)
   ========================================================= */

// The 13 townships of 花蓮縣 (Hualien County), north to south.
const HL_TOWNS = [
  ['秀林鄉', 'Xiulin'], ['新城鄉', 'Xincheng'], ['花蓮市', 'Hualien City'], ['吉安鄉', "Ji'an"],
  ['壽豐鄉', 'Shoufeng'], ['鳳林鎮', 'Fenglin'], ['萬榮鄉', 'Wanrong'], ['光復鄉', 'Guangfu'],
  ['豐濱鄉', 'Fengbin'], ['瑞穗鄉', 'Ruisui'], ['玉里鎮', 'Yuli'], ['卓溪鄉', 'Zhuoxi'], ['富里鄉', 'Fuli'],
];

const JOB_TYPES = {
  cook: { icon: '🍳', zh: '煮飯', en: 'Cooking' },
  clean: { icon: '🧹', zh: '打掃', en: 'Cleaning' },
  walk: { icon: '🚶', zh: '陪伴散步', en: 'Walk' },
  aid: { icon: '🦯', zh: '送輔具', en: 'Deliver a device' }, // booked from 住 → 租輔具, not offered in the form
};

const DAY_MS = 86400000;
const ymd = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dateEnd = (str) => { const [y, m, d] = str.split('-').map(Number); return new Date(y, m - 1, d, 23, 59, 59, 999).getTime(); };

// A simple lotus drawn for this app (not any organisation's logo).
const LOTUS = `<svg viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true" focusable="false"><g fill="currentColor"><ellipse cx="32" cy="29" rx="7" ry="17"/><ellipse cx="32" cy="29" rx="7" ry="17" transform="rotate(-36 32 50)" opacity=".85"/><ellipse cx="32" cy="29" rx="7" ry="17" transform="rotate(36 32 50)" opacity=".85"/><ellipse cx="32" cy="29" rx="6.5" ry="16" transform="rotate(-68 32 50)" opacity=".6"/><ellipse cx="32" cy="29" rx="6.5" ry="16" transform="rotate(68 32 50)" opacity=".6"/></g><path d="M12 56q10-6 20 0t20 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>`;

/* ---------- small helpers ---------- */
let vInited = false;
let vlang = 'zh';
let vMode = 'signin';
const vmem = {};
const qs =(s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const B = (zh, en) => `<span class="bi"><span>${zh}</span><span class="en" lang="en">${en}</span></span>`;
const L = (zh, en) => (vlang === 'en' ? en : zh);

// Storage with an in-memory fallback, so the page still works if the browser blocks storage.
const vget = (k, f) => (k in vmem ? vmem[k] : store.get(k, f));
const vset = (k, v) => { vmem[k] = v; store.set(k, v); };

function vinit() {
  if (vInited) return;
  vInited = true;
  vlang = vget('tc_lang', 'zh') === 'en' ? 'en' : 'zh';
  if (kw.on) {
    syncJobs();
    setInterval(syncJobs, 20000);
  }
}

/* ---------- KindWorld sync (only when config.js is filled in) ---------- */
let syncing = null;

// Fetch the shared list and keep a copy here, so screens can still draw offline.
function syncJobs() {
  if (!kw.on) return Promise.resolve(true);
  if (syncing) return syncing;
  syncing = kw.list()
    .then((list) => {
      const changed = JSON.stringify(list) !== JSON.stringify(getJobs());
      saveJobs(list);
      // Redraw lists, but never a form someone is typing in.
      if (changed && currentView() === 'home') rerender();
      return true;
    })
    .catch(() => false)
    .finally(() => { syncing = null; });
  return syncing;
}

function netFail() {
  showToast(L('無法連線，請稍後再試\nCould not connect', 'Could not connect.\nPlease try again.'));
}

async function pushJob(j) {
  if (!kw.on) return true;
  try { await kw.save(j); return true; } catch { netFail(); return false; }
}

async function dropJob(id) {
  if (!kw.on) return true;
  try { await kw.remove(id); return true; } catch { netFail(); return false; }
}

// Sign-ups from this app plus any made in the KindWorld app.
const signedUp = (j) => j.taken.length + (j.extra || 0);

const getJobs = () => vget('tc_jobs', []);
const saveJobs = (j) => vset('tc_jobs', j);
const getUsers = () => vget('tc_users', {});
const saveUsers = (u, quiet) => { vset('tc_users', u); if (!quiet && typeof syncProfile === 'function') syncProfile(); };
const sessionName = () => vget('tc_session', null);

function me() {
  const n = sessionName();
  const u = n ? getUsers()[n] : null;
  return u ? { name: n, ...u } : null;
}
function updateMe(fn) {
  const n = sessionName();
  const us = getUsers();
  if (!n || !us[n]) return;
  fn(us[n]);
  us[n].saved = Date.now();
  saveUsers(us);
}

function fmtDate(ts, lang) {
  try { return new Intl.DateTimeFormat(lang === 'en' ? 'en' : 'zh-TW', { month: 'short', day: 'numeric' }).format(new Date(ts)); }
  catch { return new Date(ts).toLocaleDateString(); }
}
const cityLabel = (zh, lang = vlang) => { const c = HL_TOWNS.find((x) => x[0] === zh); return c ? (lang === 'en' ? c[1] : c[0]) : zh; };
const isTown = (zh) => HL_TOWNS.some((x) => x[0] === zh);
function purgeExpired() {
  const js = getJobs();
  const keep = js.filter((j) => j.expires > Date.now());
  if (keep.length !== js.length) saveJobs(keep);
  return keep;
}
setInterval(() => {
  const before = getJobs().length;
  if (purgeExpired().length !== before && currentView() === 'home') rerender();
}, 60000);

function rerender() {
  const y = window.scrollY;
  renderView();
  window.scrollTo(0, y);
}

function twoTap(btn, confirmHTML, action) {
  if (btn.dataset.armed) { clearTimeout(btn._t); action(); return; }
  btn.dataset.armed = '1';
  btn.dataset.orig = btn.innerHTML;
  btn.innerHTML = confirmHTML;
  btn.classList.add('armed');
  btn._t = setTimeout(() => {
    btn.innerHTML = btn.dataset.orig;
    delete btn.dataset.armed;
    btn.classList.remove('armed');
  }, 4000);
}

// Without KindWorld, posts never leave this phone — say so plainly.
function shareNote() {
  if (kw.on) return '';
  return `<p class="ferr local-note">${B('目前只存在這支手機：還沒連上 KindWorld，所以其他手機看不到這些需求。', 'Saved on this phone only: not connected to KindWorld yet, so other phones can’t see these requests.')}</p>`;
}

function giveCard(j) {
  const types = j.types.map((k) => B(`${JOB_TYPES[k].icon} ${JOB_TYPES[k].zh}`, JOB_TYPES[k].en)).join('');
  return `
    <article class="vcard">
      <div class="jtypes">${types}</div>
      <ul class="jfacts">
        <li><span aria-hidden="true">📍</span>${B(`${j.city} ${esc(j.address)}`, `${cityLabel(j.city, 'en')}`)}</li>
        <li><span aria-hidden="true">📅</span>${B(fmtDate(dateEnd(j.date), 'zh'), fmtDate(dateEnd(j.date), 'en'))}</li>
        <li><span aria-hidden="true">🕘</span>${B(`${j.start}・${j.hours} 小時`, `${j.start} · ${j.hours} hr`)}</li>
        <li><span aria-hidden="true">👥</span>${B(`已報名 ${signedUp(j)} / ${j.people} 人`, `${signedUp(j)} of ${j.people} signed up`)}</li>
        <li><span aria-hidden="true">⏳</span>${B(`保留到 ${fmtDate(j.expires, 'zh')}，之後自動刪除`, `Kept until ${fmtDate(j.expires, 'en')}, then deleted automatically`)}</li>
      </ul>
      <a class="btn-ghost" href="${addrMap.searchURL(j.lat != null ? `${j.lat},${j.lng}` : addrMap.full(j.city, j.address))}" target="_blank" rel="noopener">${B('在 Google 地圖看位置', 'See it on Google Maps')} ↗</a>
      <button type="button" class="btn-ghost danger" data-v="del" data-id="${j.id}">${B('刪除這篇貼文', 'Delete this post')}</button>
    </article>`;
}

/* =========================================================
   Volunteer side: 我想當志工
   ========================================================= */
// Password rules: new accounts need 6+ characters (the old database allowed 4, so sign-in still accepts those).
const PW_MIN = 6;
let authBusy = false;

function renderSignIn(role = 'give') {
  const g = true;
  const T = (zh, en) => (g ? B(zh, en) : L(zh, en));
  const up = vMode === 'signup';
  const last = vget('tc_lastName', '');
  app.innerHTML = `
    ${pageHead('👤', up ? '建立帳號' : '登入', up ? 'Create account' : 'Sign in')}
    <div class="vwrap">
      <section class="vcard">
        <div class="seg wide" role="group">
          <button type="button" data-v="mode" data-m="signin" aria-pressed="${!up}">${T('登入', 'Sign in')}</button>
          <button type="button" data-v="mode" data-m="signup" aria-pressed="${up}">${T('建立帳號', 'Create account')}</button>
        </div>
        <label class="flabel gap" for="v-name">${T('帳號名稱', 'Account name')}</label>
        <input class="in" id="v-name" autocomplete="username" maxlength="20" value="${up ? '' : esc(last)}" placeholder="${up ? '例：王小明' : ''}">
        ${up ? `<p class="vnote">${T('2 到 20 個字，可以用中文。別人會看到這個名稱。', '2–20 characters; Chinese is fine. Others can see this name.')}</p>` : ''}
        <label class="flabel gap" for="v-pw">${up ? T(`密碼（至少 ${PW_MIN} 個字）`, `Password (at least ${PW_MIN} characters)`) : T('密碼', 'Password')}</label>
        <div class="pw-wrap">
          <input class="in" id="v-pw" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" maxlength="72">
          <button type="button" class="pw-eye" data-v="eye" aria-pressed="false" aria-label="顯示密碼 Show password">👁️</button>
        </div>
        ${up ? `<label class="flabel gap" for="v-pw2">${T('再打一次密碼', 'Type the password again')}</label>
        <input class="in" id="v-pw2" type="password" autocomplete="new-password" maxlength="72">` : ''}
        <p class="ferr" id="v-err" role="alert" hidden></p>
        ${up ? `<p class="vnote">${T('建立帳號，就表示您同意', 'By making an account you agree to the')} <a href="#terms">${T('使用條款', 'Terms')}</a>。</p>` : ''}
        <button type="button" class="btn-primary gap" data-v="auth" id="v-go">${up ? T('建立帳號', 'Create account') : T('登入', 'Sign in')}</button>
        ${up ? '' : `<p class="vnote">${T('忘記密碼？請看使用條款的「聯絡我們」。', 'Forgot the password? See "Speak to us" in the Terms.')}</p>`}
        <p class="vnote">${accounts.on
          ? T('帳號存在資料庫，密碼會加密保存，沒有人看得到。請不要使用其他網站的密碼。', 'Accounts are kept in the database. Passwords are stored scrambled and nobody can read them. Do not reuse a password from another site.')
          : T('示範版：帳號只存在這個瀏覽器。請不要使用其他網站的密碼。', 'Prototype: accounts stay in this browser. Do not reuse a password from another site.')}</p>
        <p class="vnote"><a href="#ngo">🏢 ${T('NGO 組織請按這裡', 'NGOs: tap here')}</a></p>
      </section>
    </div>`;
  if (!up && last) qs('#v-pw').focus({ preventScroll: true });
}

async function hashPw(name, pw) {
  const text = name.toLowerCase() + '|' + pw;
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch { return 'x' + btoa(unescape(encodeURIComponent(text))); }
}

// Signed in: keep this phone's copy of the volunteer record, and take the database copy when it is newer.
function startSession(name, serverProfile) {
  const us = getUsers();
  const key = Object.keys(us).find((k) => k.toLowerCase() === name.toLowerCase()) || name;
  const local = us[key] || { points: 0, earned: 0, hours: 0, city: '', jobs: [], created: Date.now() };
  const remote = serverProfile && typeof serverProfile === 'object' && serverProfile.saved ? serverProfile : null;
  us[key] = remote && (!local.saved || remote.saved > local.saved) ? { ...local, ...remote } : local;
  delete us[key].h; // with the database, the password check lives there, not on the phone
  saveUsers(us, true);
  vset('tc_session', key);
  vset('tc_lastName', key);
}

async function doAuth() {
  if (authBusy) return;
  const up = vMode === 'signup';
  const name = qs('#v-name').value.trim();
  const pw = qs('#v-pw').value;
  const err = qs('#v-err');
  const giveSide = !/^vol/.test(currentView());
  const fail = (zh, en) => { err.hidden = false; err.innerHTML = giveSide ? B(zh, en) : L(zh, en); say(zh); };
  if (name.length < 2 || name.length > 20) return fail('帳號名稱要 2 到 20 個字。', 'The account name needs 2–20 characters.');
  if (!pw) return fail('請打密碼。', 'Please type your password.');
  if (up && pw.length < PW_MIN) return fail(`密碼至少 ${PW_MIN} 個字。`, `The password needs at least ${PW_MIN} characters.`);
  if (up && qs('#v-pw2').value !== pw) return fail('兩次的密碼不一樣，請再打一次。', 'The two passwords are not the same. Please type them again.');

  const btn = qs('#v-go');
  const label = btn.innerHTML;
  authBusy = true; btn.disabled = true; btn.innerHTML = giveSide ? B('請稍候…', 'Please wait…') : L('請稍候…', 'Please wait…');
  try {
    if (accounts.on) {
      let res;
      try { res = await (up ? accounts.register(name, pw) : accounts.login(name, pw)); }
      catch { return fail('無法連線到帳號資料庫，請稍後再試。', 'Could not reach the account database. Please try again.'); }
      if (!res.ok) {
        if (res.error === 'taken') return fail('這個名稱已經有人用了，請換一個。', 'That name is already taken. Please choose another.');
        if (res.error === 'invalid') return fail(`名稱要 2 到 20 個字，密碼至少 ${PW_MIN} 個字。`, `Name 2–20 characters, password at least ${PW_MIN}.`);
        if (res.error === 'locked') return fail(`密碼錯太多次，請 ${res.minutes || 10} 分鐘後再試。`, `Too many wrong passwords. Try again in ${res.minutes || 10} minutes.`);
        return fail('名稱或密碼不正確。', 'Name or password is not correct.');
      }
      if (res.role === 'ngo') { startSession(res.name, res.profile); vset('tc_role', 'ngo'); go('#ngo'); return; }
      vset('tc_role', 'elder');
      startSession(res.name, res.profile);
    } else {
      const key = Object.keys(getUsers()).find((k) => k.toLowerCase() === name.toLowerCase());
      const h = await hashPw(name, pw);
      if (up) {
        if (key) return fail('這個名稱已經有人用了，請換一個。', 'That name is already taken. Please choose another.');
        const us = getUsers();
        us[name] = { h, points: 0, earned: 0, hours: 0, city: '', jobs: [], created: Date.now() };
        saveUsers(us);
        vset('tc_session', name); vset('tc_lastName', name);
      } else {
        const u = key ? getUsers()[key] : null;
        if (!u || u.h !== h) return fail('名稱或密碼不正確。', 'Name or password is not correct.');
        vset('tc_session', key); vset('tc_lastName', key);
      }
    }
    vMode = 'signin'; // next time the form is for signing in
    showToast(up ? '帳號建立好了\nAccount created' : '登入成功\nSigned in');
    say(up ? '帳號建立好了' : '登入成功');
    rerender();
  } finally {
    authBusy = false;
    if (btn.isConnected) { btn.disabled = false; btn.innerHTML = label; }
  }
}

async function signOut() {
  await accounts.logout();
  vset('tc_session', null);
  vset('tc_role', null);
  showToast('已登出\nSigned out'); say('已登出');
}

// Volunteer points and hours follow the account to another phone (needs database upgrade 2).
let profileTimer = null;
function syncProfile() {
  clearTimeout(profileTimer);
  profileTimer = setTimeout(() => {
    const u = me();
    if (!u || !accounts.on || !accounts.token()) return;
    const { name, h, ...profile } = u;
    accounts.saveProfile(profile).catch(() => {});
  }, 1500);
}

// On start: if the database ended this phone's session (password changed, account deleted), sign out here too.
window.addEventListener('load', async () => {
  if (!accounts.on || !accounts.token() || !sessionName()) return;
  try {
    const res = await accounts.session();
    if (!res.ok && res.error === 'signed_out') { await signOut(); if (/^(home|vol|give|account|ngo)/.test(currentView())) rerender(); }
    else if (res.ok) vset('tc_role', res.role || 'elder');
  } catch { /* offline: keep the session on this phone */ }
});

/* ---------- 3D township picker (花蓮縣, north to south) ---------- */
function townGrid(current, act) {
  const last = HL_TOWNS.length - 1;
  return `<div class="picker">
    <div class="hl-map" data-current="${current || ''}">
      <span class="hl-hint" aria-hidden="true">${L('點地圖或下面的按鈕', 'Tap the map or a button below')}</span>
      <span class="hl-sea" aria-hidden="true">${L('太平洋', 'Pacific')}</span>
      <span class="hl-legend" aria-hidden="true">
        <span><i style="--k:#93C29A"></i>${L('山地', 'Mountains')}</span>
        <span><i style="--k:#E9D8A9"></i>${L('縱谷', 'Rift valley')}</span>
        <span><i style="--k:#8CCBD8"></i>${L('海岸', 'Coast')}</span>
      </span>
    </div>
    <p class="towns-axis" aria-hidden="true"><span>⬆ ${L('北', 'North')}</span><span>${L('花蓮縣', 'Hualien County')}</span><span>${L('南', 'South')} ⬇</span></p>
    <div class="towns" role="group" aria-label="${L('選擇鄉鎮', 'Choose township')}">
      ${HL_TOWNS.map(([zh, en], i) => `
        <button type="button" class="town" data-v="${act}" data-c="${zh}" aria-pressed="${zh === current}" style="--i:${i}">
          <span class="town-face">
            <span class="town-loc" aria-hidden="true"><i style="--y:${Math.round((i / last) * 100)}%"></i></span>
            <span class="town-name"><span>${zh}</span><span class="en" lang="en">${en}</span></span>
            <span class="town-ok" aria-hidden="true">✓</span>
          </span>
        </button>`).join('')}
    </div>
  </div>`;
}

const pickerMap = (el) => { const m = el.closest('.picker')?.querySelector('.hl-map'); return m && m._map; };

// Pointing at a township button lights it up on the map too.
document.addEventListener('pointerover', (e) => {
  const t = e.target.closest('.town');
  if (t) pickerMap(t)?.preview(t.dataset.c);
});
document.addEventListener('pointerout', (e) => {
  const t = e.target.closest('.town');
  if (t && !t.contains(e.relatedTarget)) pickerMap(t)?.preview(null);
});
document.addEventListener('focusin', (e) => {
  const t = e.target.closest('.town');
  if (t) pickerMap(t)?.preview(t.dataset.c);
});

// The chosen tile lifts and spins toward you, the rest sink back; then `done` runs.
function pickTown(btn, done) {
  const grid = btn.closest('.towns');
  if (grid.classList.contains('picking')) return;
  grid.querySelectorAll('.town').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  say(btn.dataset.c);
  const map = pickerMap(btn);
  if (map) map.pick(btn.dataset.c);
  if (reduceMotion()) { done(); return; }
  grid.classList.add('picking');
  btn.classList.add('picked');
  setTimeout(done, map ? 1000 : 650); // a little longer so the map can lift the township
}

/* =========================================================
   Events
   ========================================================= */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-v]');
  if (!el) return;
  const d = el.dataset;
  switch (d.v) {
    case 'del': twoTap(el, B('再按一次，確定刪除', 'Tap again to delete'), async () => {
      if (!(await dropJob(d.id))) return;
      saveJobs(getJobs().filter((j) => j.id !== d.id));
      rerender();
    }); break;
    case 'mode': vMode = d.m; rerender(); break;
    case 'auth': doAuth(); break;
    case 'signout': signOut().then(rerender); break;
    case 'eye': {
      const on = el.getAttribute('aria-pressed') !== 'true';
      el.setAttribute('aria-pressed', String(on));
      document.querySelectorAll('#v-pw, #v-pw2').forEach((i) => { i.type = on ? 'text' : 'password'; });
      break;
    }
    default: break;
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && ['v-name', 'v-pw', 'v-pw2'].includes(e.target.id)) doAuth();
});

/* ---------- bottom sheet picker ---------- */
let sheetEl = null;
function closeSheet() {
  if (!sheetEl) return;
  const el = sheetEl; sheetEl = null;
  el.classList.remove('open');
  document.body.classList.remove('sheet-open');
  setTimeout(() => el.remove(), 260);
}
function openTownSheet(title, current, onPick) {
  closeSheet();
  const el = document.createElement('div');
  el.className = 'sheet-back';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="grab" aria-hidden="true"></div>
    <div class="sheet-head"><h2>${title}</h2><button type="button" class="sheet-x" data-v="sheetclose" aria-label="關閉 Close">✕</button></div>
    <div class="sheet-body">${townGrid(current, 'sheetpick')}</div>
  </div>`;
  el._pick = onPick;
  document.body.appendChild(el);
  document.body.classList.add('sheet-open');
  sheetEl = el;
  requestAnimationFrame(() => el.classList.add('open'));
  // Open at the top so the map is in view; it already shows the current township.
}
window.addEventListener('hashchange', closeSheet);
window.addEventListener('popstate', closeSheet);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
document.addEventListener('click', (e) => {
  if (!sheetEl) return;
  if (e.target === sheetEl) { closeSheet(); return; }
  const el = e.target.closest('[data-v]');
  if (!el) return;
  if (el.dataset.v === 'sheetclose') closeSheet();
  else if (el.dataset.v === 'sheetpick') {
    const f = sheetEl._pick;
    pickTown(el, () => { closeSheet(); f(el.dataset.c); });
  }
});
