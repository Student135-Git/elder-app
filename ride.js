'use strict';

/* =========================================================
   行 → 預約交通 (from a friend's "叫計程車" page, in this app's style)
   - Choose 一般計程車 or 花蓮縣長照復康巴士, where from, where to,
     date and time.
   - 送出預約 saves the trip on this phone (我的行程) and, if
     「通知家人」 is on, opens LINE with the trip written out.
   - The trip card has one big button to phone for the car. The app
     does not book the car itself — the phone call does.
   ========================================================= */

const RIDE_TYPES = {
  taxi: { icon: '🚕', zh: '一般計程車', en: 'Taxi', dz: '約 10–15 分鐘到達', de: 'Arrives in about 10–15 minutes', phone: '0800055850', pz: '計程車叫車專線', pe: 'Taxi hotline' },
  rehab: { icon: '♿', zh: '花蓮縣長照復康巴士', en: 'Accessible bus (long-term care)', dz: '輪椅可上車，請提前預約', de: 'Wheelchair access — book ahead', phone: '1966', pz: '長照專線', pe: 'Long-term care line' },
};
const RIDE_PLACES = [
  ['花蓮慈濟醫院', 'Tzu Chi Hospital'], ['門諾醫院', 'Mennonite Hospital'],
  ['衛福部花蓮醫院', 'Hualien Hospital (MOHW)'], ['國軍花蓮總醫院', 'Armed Forces Hospital'],
  ['重慶市場', 'Chongqing Market'], ['中華市場', 'Zhonghua Market'],
];

const getRides = () => { const r = store.get('rides', []); return (Array.isArray(r) ? r : []).filter((t) => t.date >= dToday()); };
const saveRides = (r) => store.set('rides', r.slice(0, 30));
const fmtPhone = (n) => (n.length === 10 ? `${n.slice(0, 4)}-${n.slice(4, 7)}-${n.slice(7)}` : n);
const homePickup = () => { const h = getHome(); return h ? `${h.town}${h.address}` : '住家'; };
const placeQuery = (p) => (/花蓮/.test(p) ? p : `花蓮縣${p}`);

// The time now, rounded up to the next 10 minutes.
function rideSoon() {
  const d = new Date(Date.now() + 10 * 60000);
  d.setMinutes(Math.ceil(d.getMinutes() / 10) * 10, 0, 0);
  return { date: ymd(d.getTime()), time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` };
}
function newRideDraft() {
  const s = rideSoon();
  return { type: 'taxi', pickup: homePickup(), dest: RIDE_PLACES[0][0], date: s.date, time: s.time, share: true };
}
let rideDraft = null;

function rideText(t) {
  const who = getFamily().me.trim();
  const r = RIDE_TYPES[t.type];
  return [
    `【生活助手】${who ? who + ' ' : '我'}預約了交通`,
    `${who || 'I'} booked a ride`,
    '',
    `交通方式 Ride: ${r.zh} ${r.en}`,
    `時間 Time: ${t.date} ${t.time}`,
    `行程 Trip: ${t.pickup} ➔ ${t.dest}`,
    `叫車電話 Phone: ${fmtPhone(r.phone)}`,
    '',
    '請家人協助留意關注！ Please keep an eye on the trip.',
  ].join('\n');
}

function rideCard(t) {
  const r = RIDE_TYPES[t.type];
  const n = daysUntil(t.date), [wz, we] = whenText(n);
  const enc = encodeURIComponent(rideText(t));
  const route = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(placeQuery(t.pickup))}&destination=${encodeURIComponent(placeQuery(t.dest))}`;
  const wa = getFamily().people.map((p, i) => ({ name: p.name || `家人 ${i + 1}`, n: waNumber(p.phone) })).filter((p) => p.n);
  const status = t.cancelled ? ['已取消', 'Cancelled'] : t.called ? ['已撥打', 'Called'] : ['還沒叫車', 'Not called yet'];
  return `
    <section class="dcard ride${t.cancelled ? ' off' : ''}${!t.cancelled && n === 0 ? ' soon' : ''}">
      <p class="dcard-t ride-top"><span class="ev-status${!t.cancelled && n === 0 ? ' soon' : ''}">${wz} ${we}</span><span class="ride-st${t.cancelled ? ' off' : t.called ? ' ok' : ''}">${status[0]} <span class="en" lang="en">${status[1]}</span></span></p>
      <p class="dbig">${r.icon} ${r.zh}<span class="en ride-sub" lang="en">${r.en}</span></p>
      <ul class="jfacts">
        <li><span aria-hidden="true">📅</span><span>${fmtDate(evDay(t.date).getTime(), 'zh')}・${t.time}</span></li>
        <li><span aria-hidden="true">📍</span><span>${dEsc(t.pickup)} ➔ ${dEsc(t.dest)}</span></li>
      </ul>
      ${t.cancelled ? `<button type="button" class="btn-ghost sm danger" data-r="del" data-id="${t.id}">${bi('刪除', 'Remove')}</button>` : `
      <a class="dbtn big" href="tel:${r.phone}" data-r="called" data-id="${t.id}" data-say="撥打叫車">📞 ${bi('撥打叫車', `<span class="ride-num">${fmtPhone(r.phone)}</span> · Call ${r.pe}`)}</a>
      <a class="action notify line" href="https://line.me/R/share?text=${enc}" target="_blank" rel="noopener" data-say="用 LINE 傳給家人">
        <span class="action-icon" aria-hidden="true">🟢</span>
        <span class="action-text"><span>用 LINE 傳給家人</span><span class="en" lang="en">Send to family on LINE</span></span>
      </a>
      ${wa.map((p) => `<a class="action notify wa" href="https://wa.me/${p.n}?text=${enc}" target="_blank" rel="noopener">
        <span class="action-icon" aria-hidden="true">💬</span>
        <span class="action-text"><span>WhatsApp 傳給 ${dEsc(p.name)}</span><span class="en" lang="en">Send on WhatsApp</span></span>
      </a>`).join('')}
      <div class="drow">
        <a class="dbtn ghost" href="${route}" target="_blank" rel="noopener">🗺️ ${bi('路線', 'Route')}</a>
        <button type="button" class="btn-ghost sm danger" data-r="cancel" data-id="${t.id}">${bi('取消行程', 'Cancel trip')}</button>
      </div>`}
    </section>`;
}

function renderRide() {
  if (!rideDraft) rideDraft = newRideDraft();
  const d = rideDraft;
  const trips = getRides().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const typeBtn = (k) => { const r = RIDE_TYPES[k]; return `
    <button type="button" class="opt ride-type" data-r="type" data-k="${k}" aria-pressed="${d.type === k}">
      <span class="ride-ic" aria-hidden="true">${r.icon}</span>
      <span class="bi"><span>${r.zh}</span><span class="en" lang="en">${r.dz} · ${r.de}</span></span>
    </button>`; };
  dailyPage('🚖', '預約交通', 'Book a ride', 'transport', `
    <section class="dcard">
      <p class="flabel">交通方式 <span class="en" lang="en">Type of ride</span></p>
      <div class="ride-types">${typeBtn('taxi')}${typeBtn('rehab')}</div>

      <label class="flabel" for="ride-pickup">上車地點 <span class="en" lang="en">Pick-up</span></label>
      <input class="in" id="ride-pickup" maxlength="60" value="${dEsc(d.pickup)}" placeholder="例：住家、中山路 123 號">

      <p class="flabel">目的地 <span class="en" lang="en">Where to</span></p>
      <div class="dslots">${RIDE_PLACES.map(([zh, en]) => `<button type="button" class="opt" data-r="dest" data-k="${zh}" aria-pressed="${d.dest === zh}">${bi(zh, en)}</button>`).join('')}</div>
      <input class="in" id="ride-dest" maxlength="60" value="${dEsc(d.dest)}" placeholder="或輸入地址 · or type an address" aria-label="目的地 Where to">

      <div class="ride-when">
        <div><label class="flabel" for="ride-date">日期 <span class="en" lang="en">Date</span></label>
          <input class="in" id="ride-date" type="date" min="${dToday()}" value="${d.date}"></div>
        <div><label class="flabel" for="ride-time">時間 <span class="en" lang="en">Time</span></label>
          <input class="in" id="ride-time" type="time" value="${d.time}"></div>
      </div>

      <button type="button" class="dtoggle" data-r="share" aria-pressed="${d.share}"><span class="dtoggle-box" aria-hidden="true"></span>${bi('送出後用 LINE 通知家人', 'Tell my family on LINE')}</button>
      <p class="ferr" id="ride-err" role="alert" hidden></p>
      <button type="button" class="dbtn big" data-r="submit" data-say="送出預約">${bi('送出預約', 'Book this ride')}</button>
    </section>

    <h2 class="ride-h" id="ride-trips">${bi('我的行程', 'My trips')}</h2>
    ${trips.length ? trips.map(rideCard).join('') : `<p class="dempty">${bi('目前尚無預約行程', 'No trips booked yet')}</p>`}

    <p class="note-box">送出預約會記下行程。請按「撥打叫車」打電話叫車；復康巴士請提前預約。<br><span lang="en">Booking saves the trip here. Tap "Call for the ride" to phone for the car; book the accessible bus ahead of time.</span></p>`);
}

function readRideDraft() {
  if (!rideDraft) return;
  const v = (id) => { const el = document.getElementById(id); return el ? el.value : null; };
  if (v('ride-pickup') !== null) {
    rideDraft.pickup = v('ride-pickup'); rideDraft.dest = v('ride-dest');
    rideDraft.date = v('ride-date'); rideDraft.time = v('ride-time');
  }
}

function submitRide() {
  const d = rideDraft;
  const pickup = d.pickup.trim() || '住家';
  const dest = d.dest.trim();
  if (dest.length < 2) { dErr('ride-err', '請選擇或輸入目的地。', 'Please choose or type where to go.'); return; }
  if (!d.date || d.date < dToday()) { dErr('ride-err', '請選今天或以後的日期。', 'Choose today or a later date.'); return; }
  if (!/^\d{2}:\d{2}$/.test(d.time || '')) { dErr('ride-err', '請選時間。', 'Please choose a time.'); return; }
  const trip = { id: 'r' + Date.now().toString(36), type: d.type, pickup, dest, date: d.date, time: d.time, at: Date.now() };
  saveRides([trip, ...getRides()]);
  const share = d.share;
  rideDraft = { ...newRideDraft(), type: d.type, pickup, share };
  // Opening LINE right away keeps it inside the tap, so the browser allows it.
  if (share) window.open(`https://line.me/R/share?text=${encodeURIComponent(rideText(trip))}`, '_blank', 'noopener');
  showToast('已記下行程，請按「撥打叫車」\nTrip saved — tap Call for the ride');
  say('已記下行程，請按撥打叫車');
  renderRide();
  const card = document.querySelector('.ride');
  if (card) card.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
}

function setRide(id, fn) { saveRides(getRides().map((t) => (t.id === id ? fn(t) : t))); }

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-r]');
  if (!el || el.disabled) return;
  const d = el.dataset;
  readRideDraft();
  switch (d.r) {
    case 'type': rideDraft.type = d.k; redraw(); break;
    case 'dest': rideDraft.dest = d.k; redraw(); break;
    case 'share': rideDraft.share = !rideDraft.share; redraw(); break;
    case 'submit': submitRide(); break;
    case 'called': setRide(d.id, (t) => ({ ...t, called: Date.now() })); setTimeout(redraw, 300); break; // let the tel: link open first
    case 'cancel': twoTap(el, bi('再按一次，確定取消', 'Tap again to cancel'), () => { setRide(d.id, (t) => ({ ...t, cancelled: Date.now() })); say('已取消行程'); redraw(); }); break;
    case 'del': saveRides(getRides().filter((t) => t.id !== d.id)); redraw(); break;
    default: break;
  }
});

// Typing a destination clears the quick-pick highlight.
document.addEventListener('input', (e) => {
  if (e.target.id === 'ride-dest') document.querySelectorAll('[data-r="dest"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === e.target.value.trim())));
});

DAILY_PAGES['go-ride'] = renderRide;
