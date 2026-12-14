'use strict';

/* =========================================================
   👤 我的帳號 (#account) and 🏢 NGO (#ngo)
   - 我的帳號: who is signed in, sign out, change password,
     delete account. Reached from the home screen.
   - NGO: an organisation makes an NGO account (it waits until the
     app owner approves it in Supabase), then publishes volunteer
     work. The work is saved in our database in KindWorld's mission
     format and sent to KindWorld (when config.js has the KindWorld
     key). It is shown in the KindWorld app, not in 生活助手.
   Needs database/upgrade-2-accounts-ngo.sql in Supabase.
   ========================================================= */

const NGO_CATEGORIES = [
  ['Community', '社區服務', 'Community'], ['Healthcare', '醫療照護', 'Healthcare'], ['Education', '教育', 'Education'],
  ['Environment', '環境', 'Environment'], ['Animals', '動物', 'Animals'],
];
const NGO_PW_MIN = 8;
let ngoMode = 'signin';
let ngoInfo = null;          // { role, ngo_status, org } from the database
let ngoList = null;          // my published missions
let ngoInboxList = null;     // 居家 bookings waiting for an NGO (null = not loaded, false = database not upgraded)
const ngoPeople = {};        // request id → how many volunteers the NGO asks for
let ngoDraft = null;
let ngoBusy = false;
const NGO_UPGRADE_MSG = ['資料庫還沒更新。請先在 Supabase 執行 database/upgrade-2-accounts-ngo.sql。', 'The database needs updating: run database/upgrade-2-accounts-ngo.sql in Supabase first.'];

const acctErr = (id, zh, en) => { const el = document.getElementById(id); if (!el) return; el.hidden = false; el.innerHTML = B(zh, en); el.scrollIntoView({ block: 'center' }); say(zh); };

/* ---------- 👤 我的帳號 ---------- */
function renderAccount() {
  vinit();
  setHeader('我的帳號', true, 'account', 'tc');
  app.className = '';
  const u = me();
  if (!u) { renderSignIn('account'); return; }
  const role = vget('tc_role', 'elder');
  const db = accounts.on && accounts.token();
  app.innerHTML = `${pageHead('👤', '我的帳號', 'My account')}
    <div class="dwrap">
      <section class="dcard center">
        <p class="acct-name">${esc(u.name)}</p>
        <p class="en">${role === 'ngo' ? B('NGO 組織帳號', 'NGO account') : B('一般帳號', 'Personal account')}</p>
        ${role === 'ngo' ? `<a class="dbtn" href="#ngo">🏢 ${B('NGO 發布志工活動', 'NGO: publish volunteer work')}</a>` : ''}
        <button type="button" class="dbtn ghost" data-acct="signout">${B('登出', 'Sign out')}</button>
      </section>

      <section class="dcard">
        <p class="dcard-t">🔑 ${B('修改密碼', 'Change password')}</p>
        ${db ? `
        <label class="flabel" for="a-old">${B('現在的密碼', 'Current password')}</label>
        <input class="in" id="a-old" type="password" autocomplete="current-password" maxlength="72">
        <label class="flabel" for="a-new">${B(`新密碼（至少 ${role === 'ngo' ? NGO_PW_MIN : PW_MIN} 個字）`, `New password (at least ${role === 'ngo' ? NGO_PW_MIN : PW_MIN} characters)`)}</label>
        <input class="in" id="a-new" type="password" autocomplete="new-password" maxlength="72">
        <label class="flabel" for="a-new2">${B('再打一次新密碼', 'Type the new password again')}</label>
        <input class="in" id="a-new2" type="password" autocomplete="new-password" maxlength="72">
        <p class="ferr" id="a-pw-err" role="alert" hidden></p>
        <button type="button" class="dbtn" data-acct="pw">${B('儲存新密碼', 'Save the new password')}</button>
        <p class="note">${B('改好以後，其他手機會被登出。', 'Other phones are signed out after the change.')}</p>`
        : `<p class="note">${accounts.on ? B('請先登出再登入一次，才能修改密碼。（如果還是不行，資料庫要先更新。）', 'Sign out and sign in again to change the password. (If it still does not work, the database needs updating.)') : B('示範版不能修改密碼。', 'Not available in the prototype.')}</p>`}
      </section>

      <section class="dcard">
        <p class="dcard-t">🗑️ ${B('刪除帳號', 'Delete account')}</p>
        <p class="note">${B('帳號、積分和發布的活動都會刪除，不能復原。', 'The account, points and published work are deleted. This cannot be undone.')}</p>
        ${db ? `
        <label class="flabel" for="a-del">${B('請打密碼確認', 'Type your password to confirm')}</label>
        <input class="in" id="a-del" type="password" autocomplete="current-password" maxlength="72">
        <p class="ferr" id="a-del-err" role="alert" hidden></p>
        <button type="button" class="btn-ghost danger" data-acct="delete">${B('刪除我的帳號', 'Delete my account')}</button>`
        : `<p class="note">${B('請先登出再登入一次，才能刪除帳號。', 'Sign out and sign in again to delete the account.')}</p>`}
      </section>
      <p class="home-foot"><a href="#terms">📜 使用條款 <span lang="en">Terms</span></a><a href="#ngo">🏢 NGO 組織 <span lang="en">NGOs</span></a></p>
    </div>`;
}

async function changePw() {
  const o = document.getElementById('a-old').value, n = document.getElementById('a-new').value, n2 = document.getElementById('a-new2').value;
  const min = vget('tc_role', 'elder') === 'ngo' ? NGO_PW_MIN : PW_MIN;
  if (!o) return acctErr('a-pw-err', '請打現在的密碼。', 'Type your current password.');
  if (n.length < min) return acctErr('a-pw-err', `新密碼至少 ${min} 個字。`, `The new password needs at least ${min} characters.`);
  if (n !== n2) return acctErr('a-pw-err', '兩次的新密碼不一樣。', 'The two new passwords are not the same.');
  let res;
  try { res = await accounts.changePassword(o, n); } catch { return acctErr('a-pw-err', '無法連線，請稍後再試。', 'Could not connect. Please try again.'); }
  if (!res.ok) {
    if (res.error === 'wrong') return acctErr('a-pw-err', '現在的密碼不正確。', 'The current password is not correct.');
    if (res.error === 'upgrade') return acctErr('a-pw-err', ...NGO_UPGRADE_MSG);
    if (res.error === 'signed_out') { await signOut(); rerender(); return; }
    return acctErr('a-pw-err', `新密碼至少 ${min} 個字。`, `The new password needs at least ${min} characters.`);
  }
  showToast('密碼改好了\nPassword changed'); say('密碼改好了');
  rerender();
}

async function deleteAccount(btn) {
  const pw = document.getElementById('a-del').value;
  if (!pw) return acctErr('a-del-err', '請打密碼確認。', 'Type your password to confirm.');
  twoTap(btn, B('再按一次，確定刪除', 'Tap again to delete'), async () => {
    let res;
    try { res = await accounts.deleteAccount(pw); } catch { return acctErr('a-del-err', '無法連線，請稍後再試。', 'Could not connect. Please try again.'); }
    if (!res.ok) {
      if (res.error === 'wrong') return acctErr('a-del-err', '密碼不正確。', 'The password is not correct.');
      if (res.error === 'upgrade') return acctErr('a-del-err', ...NGO_UPGRADE_MSG);
      if (res.error === 'signed_out') { await signOut(); rerender(); showToast('請重新登入再刪除\nPlease sign in again, then delete'); return; }
      return acctErr('a-del-err', '沒有刪除，請稍後再試。', 'The account was not deleted. Please try again.');
    }
    const n = sessionName();
    const us = getUsers(); delete us[n]; saveUsers(us, true);
    store.set('acctToken', null);
    vset('tc_session', null); vset('tc_role', null); vset('tc_lastName', '');
    showToast('帳號已刪除\nAccount deleted'); say('帳號已刪除');
    go('#');
  });
}

/* ---------- 🏢 NGO ---------- */
function ngoSignInHTML() {
  const up = ngoMode === 'signup';
  return `${pageHead('🏢', 'NGO 發布志工活動', 'NGO: publish volunteer work')}
    <div class="dwrap">
      <p class="note-box">${B('NGO 組織可以在這裡發布志工活動。活動會送到 KindWorld，讓志工報名。新帳號要等管理員審核通過，才能發布。', 'NGOs publish volunteer work here. It goes to KindWorld, where volunteers sign up. A new account can publish after the app owner approves it.')}</p>
      <section class="dcard">
        <div class="seg wide" role="group">
          <button type="button" data-ngo="mode" data-m="signin" aria-pressed="${!up}">${B('NGO 登入', 'NGO sign in')}</button>
          <button type="button" data-ngo="mode" data-m="signup" aria-pressed="${up}">${B('申請 NGO 帳號', 'Apply for an NGO account')}</button>
        </div>
        <label class="flabel" for="n-name">${B('帳號名稱', 'Account name')}</label>
        <input class="in" id="n-name" autocomplete="username" maxlength="20">
        <label class="flabel" for="n-pw">${up ? B(`密碼（至少 ${NGO_PW_MIN} 個字）`, `Password (at least ${NGO_PW_MIN} characters)`) : B('密碼', 'Password')}</label>
        <input class="in" id="n-pw" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" maxlength="72">
        ${up ? `
        <label class="flabel" for="n-pw2">${B('再打一次密碼', 'Type the password again')}</label>
        <input class="in" id="n-pw2" type="password" autocomplete="new-password" maxlength="72">
        <label class="flabel" for="n-org">${B('組織名稱', 'Organization name')}</label>
        <input class="in" id="n-org" maxlength="60" placeholder="例：花蓮縣愛心協會">
        <label class="flabel" for="n-email">${B('Email（和 KindWorld NGO 帳號相同）', 'Email (the same as your KindWorld NGO account)')}</label>
        <input class="in" id="n-email" type="email" autocomplete="email" maxlength="120">
        <label class="flabel" for="n-phone">${B('電話', 'Phone')}</label>
        <input class="in" id="n-phone" type="tel" autocomplete="tel" maxlength="30">
        <label class="flabel" for="n-web">${B('網站（選填）', 'Website (optional)')}</label>
        <input class="in" id="n-web" type="url" maxlength="200" placeholder="https://">
        <label class="flabel" for="n-about">${B('組織介紹', 'About the organization')}</label>
        <textarea class="in" id="n-about" rows="3" maxlength="1000"></textarea>
        <p class="vnote">${B('申請，就表示您同意', 'By applying you agree to the')} <a href="#terms">${B('使用條款', 'Terms')}</a>。</p>` : ''}
        <p class="ferr" id="n-err" role="alert" hidden></p>
        <button type="button" class="dbtn big" data-ngo="auth" id="n-go">${up ? B('送出申請', 'Send the application') : B('登入', 'Sign in')}</button>
      </section>
    </div>`;
}

function ngoMissionCard(m) {
  const d = m.data || {};
  return `<section class="dcard ngo-m">
      <p class="dcard-t">${esc(d.title || '')}</p>
      <ul class="jfacts">
        <li><span aria-hidden="true">📅</span><span>${esc(d.date || '')}・${esc(d.startTime || '')}–${esc(d.endTime || '')}</span></li>
        <li><span aria-hidden="true">📍</span><span>${esc(d.location || '')}</span></li>
        <li><span aria-hidden="true">👥</span><span>${B(`需要 ${d.maxParticipants || 0} 人`, `${d.maxParticipants || 0} people needed`)}</span></li>
      </ul>
      <p class="wn-st ${m.kw_synced ? 'ok' : 'bad'}">${m.kw_synced ? `✅ ${B('已送到 KindWorld', 'Sent to KindWorld')}` : `⏳ ${B('等待送到 KindWorld', 'Waiting to go to KindWorld')}`}</p>
      <button type="button" class="btn-ghost sm danger" data-ngo="del" data-id="${esc(m.doc_id)}">${B('刪除', 'Delete')}</button>
    </section>`;
}

function ngoFormHTML() {
  const d = ngoDraft;
  const min = ymd(Date.now() + DAY_MS);
  const times = []; for (let h = 6; h <= 20; h++) for (const mm of ['00', '30']) times.push(`${String(h).padStart(2, '0')}:${mm}`);
  return `<section class="dcard" id="ngo-form">
      <p class="dcard-t">＋ ${B('發布志工活動', 'Publish volunteer work')}</p>
      <label class="flabel" for="m-title">${B('活動名稱', 'Title')}</label>
      <input class="in" id="m-title" maxlength="120" value="${esc(d.title)}" placeholder="例：陪長者散步、社區打掃">
      <label class="flabel" for="m-desc">${B('內容（要做什麼、要帶什麼）', 'What volunteers will do and bring')}</label>
      <textarea class="in" id="m-desc" rows="4" maxlength="1500">${esc(d.desc)}</textarea>
      <label class="flabel" for="m-cat">${B('類別', 'Category')}</label>
      <select class="in" id="m-cat">${NGO_CATEGORIES.map(([v, zh, en]) => `<option value="${v}"${d.cat === v ? ' selected' : ''}>${zh} ${en}</option>`).join('')}</select>
      <label class="flabel" for="m-town">${B('鄉鎮（花蓮縣）', 'Township (Hualien)')}</label>
      <select class="in" id="m-town">${HL_TOWNS.map(([zh, en]) => `<option value="${zh}"${d.town === zh ? ' selected' : ''}>${zh} ${en}</option>`).join('')}</select>
      <label class="flabel" for="m-addr">${B('集合地點', 'Meeting place')}</label>
      <input class="in" id="m-addr" maxlength="120" value="${esc(d.addr)}" placeholder="例：中山路 100 號 社區活動中心">
      <div class="ride-when">
        <div><label class="flabel" for="m-date">${B('日期', 'Date')}</label><input class="in" id="m-date" type="date" min="${min}" value="${esc(d.date)}"></div>
        <div><label class="flabel" for="m-start">${B('開始', 'Start')}</label><select class="in" id="m-start">${times.map((t) => `<option${t === d.start ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      </div>
      <div class="ride-when">
        <div><label class="flabel" for="m-hours">${B('幾小時', 'Hours')}</label><select class="in" id="m-hours">${[1, 2, 3, 4, 5, 6, 7, 8].map((h) => `<option${h === d.hours ? ' selected' : ''}>${h}</option>`).join('')}</select></div>
        <div><label class="flabel" for="m-people">${B('需要幾人', 'People')}</label><input class="in" id="m-people" type="number" min="1" max="200" value="${d.people}"></div>
      </div>
      <p class="ferr" id="m-err" role="alert" hidden></p>
      <button type="button" class="dbtn big" data-ngo="publish" id="m-go">${B('發布到 KindWorld', 'Publish to KindWorld')}</button>
    </section>`;
}

const newNgoDraft = () => ({ title: '', desc: '', cat: 'Community', town: '花蓮市', addr: '', date: ymd(Date.now() + 7 * DAY_MS), start: '09:00', hours: 2, people: 5 });

function renderNgo() {
  vinit();
  setHeader('NGO', true, 'ngo', 'tc');
  app.className = '';
  const u = me();
  if (!u) { app.innerHTML = ngoSignInHTML(); return; }
  if (vget('tc_role', 'elder') !== 'ngo') {
    app.innerHTML = `${pageHead('🏢', 'NGO', 'NGO')}<div class="dwrap">
      <p class="note-box">${B(`您現在用「${esc(u.name)}」登入，這不是 NGO 帳號。要發布志工活動，請先登出，再用 NGO 帳號登入或申請。`, `You are signed in as "${esc(u.name)}", which is not an NGO account. Sign out, then sign in or apply with an NGO account.`)}</p>
      <button type="button" class="dbtn" data-ngo="signout">${B('登出', 'Sign out')}</button></div>`;
    return;
  }
  if (!ngoInfo) { app.innerHTML = `${pageHead('🏢', 'NGO', 'NGO')}<div class="dwrap"><p class="dempty">${B('載入中…', 'Loading…')}</p></div>`; loadNgo(); return; }
  const org = ngoInfo.org || {};
  const head = `${pageHead('🏢', esc(org.orgName || u.name), 'NGO')}
    <div class="dwrap">
      <section class="dcard">
        <p class="dcard-t">${esc(org.orgName || '')}</p>
        <ul class="jfacts">
          <li><span aria-hidden="true">👤</span><span>${esc(u.name)}</span></li>
          ${org.email ? `<li><span aria-hidden="true">✉️</span><span>${esc(org.email)}</span></li>` : ''}
          ${org.phone ? `<li><span aria-hidden="true">📞</span><span>${esc(org.phone)}</span></li>` : ''}
        </ul>
        <div class="drow"><a class="dbtn ghost" href="#account">👤 ${B('我的帳號', 'My account')}</a><button type="button" class="btn-ghost sm" data-ngo="signout">${B('登出', 'Sign out')}</button></div>
      </section>`;
  if (ngoInfo.ngo_status !== 'approved') {
    app.innerHTML = `${head}
      <section class="dcard center">
        <p class="dbig">${ngoInfo.ngo_status === 'rejected' ? '❌' : '⏳'}</p>
        <p class="dbig">${ngoInfo.ngo_status === 'rejected' ? B('申請沒有通過', 'The application was not approved') : B('等待審核', 'Waiting for approval')}</p>
        <p class="note">${ngoInfo.ngo_status === 'rejected'
          ? B('請聯絡我們了解原因。', 'Please contact us to find out why.')
          : B('管理員確認您的組織後，就可以發布志工活動。', 'After the app owner checks your organization, you can publish volunteer work.')}</p>
        <button type="button" class="dbtn ghost" data-ngo="refresh">🔄 ${B('重新檢查', 'Check again')}</button>
      </section></div>`;
    return;
  }
  if (!ngoDraft) ngoDraft = newNgoDraft();
  const list = ngoList || [];
  app.innerHTML = `${head}
      <p class="wn-st ${kw.on ? 'ok' : 'bad'}">${kw.on ? `✅ ${B('已連線 KindWorld', 'Connected to KindWorld')}` : `⏳ ${B('KindWorld 還沒連線：活動會先存起來，連線後自動送出。', 'KindWorld is not connected yet: work is saved and sent once it is connected.')}`}</p>
      ${ngoInboxHTML()}
      ${ngoFormHTML()}
      <h2 class="ride-h">${B(`我發布的活動（${list.length}）`, `My published work (${list.length})`)}</h2>
      ${list.length ? list.map(ngoMissionCard).join('') : `<p class="dempty">${B('還沒有發布活動。', 'Nothing published yet.')}</p>`}
      <p class="note-box">${B('志工在 KindWorld App 報名。這裡發布的活動不會顯示在生活助手裡。', 'Volunteers sign up in the KindWorld app. Work published here is not shown inside 生活助手.')}</p>
    </div>`;
}

async function loadNgo() {
  try {
    const s = await accounts.session();
    if (!s.ok) {
      if (s.error === 'signed_out') { await signOut(); rerender(); return; }
      app.innerHTML = `${pageHead('🏢', 'NGO', 'NGO')}<div class="dwrap"><p class="note-box">${B(...NGO_UPGRADE_MSG)}</p></div>`;
      return;
    }
    ngoInfo = s;
    vset('tc_role', s.role);
    if (s.role === 'ngo' && s.ngo_status === 'approved') {
      const r = await accounts.ngoMine();
      ngoList = r.ok ? r.missions : [];
      const ib = await accounts.ngoInbox();
      ngoInboxList = ib.ok ? ib.requests : (ib.error === 'upgrade' ? false : []);
      await sendPending();
    }
  } catch {
    app.innerHTML = `${pageHead('🏢', 'NGO', 'NGO')}<div class="dwrap"><p class="note-box">${B('無法連線，請稍後再試。', 'Could not connect. Please try again.')}</p><button type="button" class="dbtn ghost" data-ngo="refresh">🔄 ${B('再試一次', 'Try again')}</button></div>`;
    return;
  }
  if (currentView() === 'ngo') rerender();
}

// Send anything not yet in KindWorld (published while KindWorld was not connected, or a failed send).
async function sendPending() {
  if (!kw.on || !ngoList) return;
  for (const m of ngoList.filter((x) => !x.kw_synced)) {
    try { await kw.saveMission(m.doc_id, m.data); await accounts.ngoSynced(m.doc_id); m.kw_synced = true; } catch { break; }
  }
}

function readNgoDraft() {
  const v = (id) => { const el = document.getElementById(id); return el ? el.value : null; };
  if (!ngoDraft || v('m-title') === null) return;
  Object.assign(ngoDraft, { title: v('m-title'), desc: v('m-desc'), cat: v('m-cat'), town: v('m-town'), addr: v('m-addr'), date: v('m-date'), start: v('m-start'), hours: Number(v('m-hours')), people: Number(v('m-people')) });
}

async function ngoPublish() {
  readNgoDraft();
  const d = ngoDraft;
  const title = d.title.trim(), desc = d.desc.trim(), addr = d.addr.trim();
  if (title.length < 2) return acctErr('m-err', '請填活動名稱。', 'Please give a title.');
  if (desc.length < 5) return acctErr('m-err', '請寫活動內容。', 'Please describe the work.');
  if (addr.length < 2) return acctErr('m-err', '請填集合地點。', 'Please give the meeting place.');
  if (!d.date || d.date <= ymd(Date.now())) return acctErr('m-err', '請選明天或以後的日期。', 'Choose tomorrow or a later date.');
  if (!(d.people >= 1 && d.people <= 200)) return acctErr('m-err', '人數要 1 到 200。', 'People: 1 to 200.');
  const id = Date.now();
  const deadline = new Date(evDay(d.date).getTime() - DAY_MS); deadline.setHours(18, 0, 0, 0);
  const mission = {
    id, title, description: desc,
    location: `花蓮縣${d.town} ${addr}`, city: d.town,
    date: d.date, startTime: d.start, endTime: kwEndTime(d.start, d.hours), hours: d.hours,
    participants: `0/${d.people}`, maxParticipants: d.people, minParticipants: 1, currentParticipants: 0,
    category: d.cat, difficulty: 'Easy', image: '', joined: false,
    region: 'EA', country: 'Taiwan', language: 'zh-TW', registrationDeadline: deadline.toISOString(),
  };
  const btn = document.getElementById('m-go');
  if (ngoBusy) return;
  ngoBusy = true; btn.disabled = true;
  try {
    const res = await accounts.ngoPublish(id, mission);
    if (!res.ok) {
      if (res.error === 'not_approved') return acctErr('m-err', '帳號還在審核中。', 'The account is still waiting for approval.');
      if (res.error === 'upgrade') return acctErr('m-err', ...NGO_UPGRADE_MSG);
      if (res.error === 'signed_out') { await signOut(); rerender(); return; }
      return acctErr('m-err', '資料不正確，請檢查後再試。', 'Something is not right. Please check and try again.');
    }
    const row = { doc_id: String(id), data: res.data, kw_synced: false };
    if (kw.on) {
      try { await kw.saveMission(row.doc_id, row.data); await accounts.ngoSynced(row.doc_id); row.kw_synced = true; } catch { /* sent later */ }
    }
    ngoList = [row, ...(ngoList || [])];
    ngoDraft = newNgoDraft();
    showToast(row.kw_synced ? '已發布到 KindWorld\nPublished to KindWorld' : '已儲存，KindWorld 連線後會送出\nSaved; sent when KindWorld is connected');
    say('已發布');
    rerender();
  } catch {
    acctErr('m-err', '無法連線，請稍後再試。', 'Could not connect. Please try again.');
  } finally {
    ngoBusy = false;
    if (btn.isConnected) btn.disabled = false;
  }
}

function kwEndTime(start, hours) {
  const [h, m] = start.split(':').map(Number);
  const t = h * 60 + m + hours * 60;
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

async function ngoAuth() {
  if (ngoBusy) return;
  const up = ngoMode === 'signup';
  const v = (id) => (document.getElementById(id) ? document.getElementById(id).value.trim() : '');
  const name = v('n-name'), pw = document.getElementById('n-pw').value;
  if (name.length < 2 || name.length > 20) return acctErr('n-err', '帳號名稱要 2 到 20 個字。', 'The account name needs 2–20 characters.');
  if (!pw) return acctErr('n-err', '請打密碼。', 'Please type the password.');
  let org;
  if (up) {
    if (pw.length < NGO_PW_MIN) return acctErr('n-err', `密碼至少 ${NGO_PW_MIN} 個字。`, `The password needs at least ${NGO_PW_MIN} characters.`);
    if (document.getElementById('n-pw2').value !== pw) return acctErr('n-err', '兩次的密碼不一樣。', 'The two passwords are not the same.');
    org = { orgName: v('n-org'), email: v('n-email'), phone: v('n-phone'), website: v('n-web'), about: v('n-about') };
    if (org.orgName.length < 2) return acctErr('n-err', '請填組織名稱。', 'Please give the organization name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(org.email)) return acctErr('n-err', '請填正確的 Email。', 'Please give a correct email.');
  }
  if (!accounts.on) return acctErr('n-err', '這個版本沒有連線帳號資料庫。', 'This version has no account database.');
  const btn = document.getElementById('n-go');
  ngoBusy = true; btn.disabled = true;
  try {
    let res;
    try { res = await (up ? accounts.registerNgo(name, pw, org) : accounts.login(name, pw)); }
    catch { return acctErr('n-err', '無法連線，請稍後再試。', 'Could not connect. Please try again.'); }
    if (!res.ok) {
      if (res.error === 'taken') return acctErr('n-err', '這個帳號名稱已經有人用了。', 'That account name is already taken.');
      if (res.error === 'locked') return acctErr('n-err', `密碼錯太多次，請 ${res.minutes || 10} 分鐘後再試。`, `Too many wrong passwords. Try again in ${res.minutes || 10} minutes.`);
      if (res.error === 'upgrade') return acctErr('n-err', ...NGO_UPGRADE_MSG);
      if (res.error === 'invalid') return acctErr('n-err', '資料不正確，請檢查後再試。', 'Something is not right. Please check and try again.');
      return acctErr('n-err', '名稱或密碼不正確。', 'Name or password is not correct.');
    }
    if (!res.role) { await accounts.logout(); return acctErr('n-err', ...NGO_UPGRADE_MSG); }
    startSession(res.name, res.profile);
    vset('tc_role', res.role);
    ngoMode = 'signin'; // next time this phone shows the form, it is for signing in
    ngoInfo = res; ngoList = null;
    if (res.role === 'ngo' && res.ngo_status === 'approved') { ngoInfo = null; }
    showToast(up ? '申請已送出\nApplication sent' : '登入成功\nSigned in');
    rerender();
  } finally {
    ngoBusy = false;
    if (btn.isConnected) btn.disabled = false;
  }
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-acct]');
  if (a) {
    if (a.dataset.acct === 'signout') signOut().then(() => go('#'));
    else if (a.dataset.acct === 'pw') changePw();
    else if (a.dataset.acct === 'delete') deleteAccount(a);
    return;
  }
  const n = e.target.closest('[data-ngo]');
  if (!n || n.disabled) return;
  const d = n.dataset;
  switch (d.ngo) {
    case 'mode': ngoMode = d.m; rerender(); break;
    case 'auth': ngoAuth(); break;
    case 'signout': signOut().then(() => { ngoInfo = null; ngoList = null; rerender(); }); break;
    case 'refresh': ngoInfo = null; ngoList = null; ngoInboxList = null; rerender(); break;
    case 'people': ngoPeople[d.id] = Math.max(1, Math.min(10, (ngoPeople[d.id] || 1) + Number(d.d))); rerender(); break;
    case 'accept': ngoDecide(n, Number(d.id), true); break;
    case 'decline': twoTap(n, B('再按一次，確定無法安排', 'Tap again to decline'), () => ngoDecide(n, Number(d.id), false)); break;
    case 'publish': ngoPublish(); break;
    case 'del': twoTap(n, B('再按一次，確定刪除', 'Tap again to delete'), async () => {
      try {
        const r = await accounts.ngoDelete(d.id);
        if (!r.ok) throw new Error(r.error);
        if (kw.on) await kw.remove(d.id).catch(() => {});
        ngoList = (ngoList || []).filter((m) => m.doc_id !== d.id);
        rerender();
      } catch { showToast('無法刪除，請稍後再試\nCould not delete'); }
    }); break;
    default: break;
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && ['n-name', 'n-pw', 'n-pw2'].includes(e.target.id)) ngoAuth();
});
// Leaving the NGO page keeps the form text; a new visit reloads the list.
window.addEventListener('hashchange', () => { if (currentView() === 'ngo') { readNgoDraft(); } else { ngoInfo = null; ngoList = null; ngoInboxList = null; } });

/* ---------- NGO inbox: 居家 bookings (打掃, 陪伴散步) ---------- */
const REQ_KIND = { clean: ['🧹', '打掃', 'Cleaning', 'Community'], walk: ['🚶', '陪伴散步', 'A walk together', 'Healthcare'], aid: ['🦯', '送輔具', 'Deliver a device', 'Healthcare'] };

function ngoInboxHTML() {
  if (ngoInboxList === false) return `<p class="note-box">${B('居家預約還不能送到這裡：資料庫要先執行 database/upgrade-3-requests.sql。', 'Live / Reside bookings cannot come here yet: run database/upgrade-3-requests.sql first.')}</p>`;
  const list = ngoInboxList || [];
  const waiting = list.filter((r) => r.status === 'pending');
  const done = list.filter((r) => r.status !== 'pending');
  return `<h2 class="ride-h">${B(`📥 居家預約（${waiting.length} 個等您確認）`, `📥 Live / Reside bookings (${waiting.length} waiting)`)}</h2>
    ${waiting.length ? waiting.map(inboxCard).join('') : `<p class="dempty">${B('目前沒有等待確認的預約。', 'No bookings are waiting.')}</p>`}
    ${done.length ? `<details class="wn-more"><summary>${B(`我處理過的（${done.length}）`, `Handled by me (${done.length})`)}</summary>${done.map(inboxCard).join('')}</details>` : ''}`;
}

function inboxCard(r) {
  const k = REQ_KIND[r.kind] || REQ_KIND.clean;
  const d = r.data || {};
  const n = ngoPeople[r.id] || (r.kind === 'clean' ? 2 : 1);
  ngoPeople[r.id] = n;
  const place = `花蓮縣${d.town || ''}${d.address || ''}`;
  const status = { approved: ['✅', '已接受，已發布', 'Accepted and published'], rejected: ['❌', '無法安排', 'Declined'], cancelled: ['🚫', '長輩已取消', 'Cancelled by the elder'] }[r.status];
  return `<section class="dcard inbox ${r.status}">
      <p class="dcard-t">${k[0]} ${d.itemZh ? B(`${k[1]}：${esc(d.itemZh)}`, `${k[2]}: ${esc(d.itemEn || '')}`) : B(k[1], k[2])}</p>
      <ul class="jfacts">
        <li><span aria-hidden="true">👤</span><span>${esc(r.requester)}</span></li>
        <li><span aria-hidden="true">📅</span><span>${esc(d.date || '')}・${esc(d.start || '')}–${esc(d.end || '')}</span></li>
        <li><span aria-hidden="true">📍</span><span>${esc(place)}</span></li>
      </ul>
      <a class="dbtn ghost" href="${addrMap.searchURL(d.lat != null ? `${d.lat},${d.lng}` : place)}" target="_blank" rel="noopener">🗺️ ${B('地圖', 'Map')} ↗</a>
      ${status ? `<p class="wn-st ${r.status === 'approved' ? 'ok' : 'bad'}">${status[0]} ${B(status[1], status[2])}</p>` : `
      <div class="drow ngo-people"><span>${B('需要幾位志工', 'Volunteers needed')}</span>
        <span class="nstep-mini"><button type="button" class="btn-ghost sm" data-ngo="people" data-id="${r.id}" data-d="-1" aria-label="少一位">−</button><strong>${n}</strong><button type="button" class="btn-ghost sm" data-ngo="people" data-id="${r.id}" data-d="1" aria-label="多一位">＋</button></span></div>
      <button type="button" class="dbtn" data-ngo="accept" data-id="${r.id}">✅ ${B('接受並發布到 KindWorld', 'Accept and publish to KindWorld')}</button>
      <button type="button" class="btn-ghost danger" data-ngo="decline" data-id="${r.id}">${B('無法安排', 'Decline')}</button>`}
    </section>`;
}

// The KindWorld mission for a booking. Only the township goes public; the NGO gives volunteers the address.
function requestMission(r, id, people) {
  const k = REQ_KIND[r.kind] || REQ_KIND.clean;
  const d = r.data;
  const org = (ngoInfo && ngoInfo.org && ngoInfo.org.orgName) || '';
  const deadline = new Date(evDay(d.date).getTime());
  const [h, m] = d.start.split(':').map(Number);
  deadline.setHours(Math.max(0, h - 3), m, 0, 0); // sign-ups close 3 hours before
  return {
    id, title: `${k[1]}${d.itemZh ? `（${d.itemZh}）` : ''} ${k[2]}・${d.town}`,
    description: `幫花蓮縣${d.town}的長輩${k[1]}。${d.date} ${d.start}–${d.end}。詳細地址由 ${org} 告訴報名的志工。\n${k[2]} for an elder in ${d.town}, Hualien, on ${d.date}, ${d.start}–${d.end}. ${org} gives volunteers the address.`,
    location: `花蓮縣${d.town}`, city: d.town,
    date: d.date, startTime: d.start, endTime: d.end, hours: Number(d.hours) || 1,
    participants: `0/${people}`, maxParticipants: people, minParticipants: 1, currentParticipants: 0,
    category: k[3], difficulty: 'Easy', image: '', joined: false,
    region: 'EA', country: 'Taiwan', language: 'zh-TW', registrationDeadline: deadline.toISOString(),
  };
}

async function ngoDecide(btn, id, approve) {
  if (ngoBusy) return;
  const r = (ngoInboxList || []).find((x) => x.id === id);
  if (!r) return;
  ngoBusy = true; btn.disabled = true;
  try {
    const docId = Date.now();
    const res = approve
      ? await accounts.ngoDecide(id, true, docId, requestMission(r, docId, ngoPeople[id] || 1))
      : await accounts.ngoDecide(id, false);
    if (!res.ok) {
      if (res.error === 'not_pending') showToast('這個預約已經處理或取消了\nThis booking was already handled or cancelled');
      else if (res.error === 'signed_out') { await signOut(); rerender(); return; }
      else showToast('無法處理，請稍後再試\nCould not do it. Please try again.');
    } else if (approve) {
      const row = { doc_id: String(docId), data: res.data, kw_synced: false };
      if (kw.on) {
        try { await kw.saveMission(row.doc_id, row.data); await accounts.ngoSynced(row.doc_id); row.kw_synced = true; } catch { /* sent later */ }
      }
      ngoList = [row, ...(ngoList || [])];
      showToast(row.kw_synced ? '已接受，已發布到 KindWorld\nAccepted and published to KindWorld' : '已接受；KindWorld 連線後會發布\nAccepted; published when KindWorld is connected');
      say('已接受');
    } else { showToast('已回覆：無法安排\nDeclined'); }
    const ib = await accounts.ngoInbox();
    if (ib.ok) ngoInboxList = ib.requests;
    rerender();
  } catch {
    showToast('無法連線，請稍後再試\nCould not connect');
  } finally {
    ngoBusy = false;
    if (btn.isConnected) btn.disabled = false;
  }
}
