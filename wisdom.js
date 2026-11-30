'use strict';

/* =========================================================
   樂 → 每日智慧語 Daily wise words
   From a friend's project (wiseworldnreminder.netlify.app), in this
   app's style: one short saying a day, its meaning and a question
   to think about, read aloud, saved, or sent to family.
   Sayings are plain-language adaptations of the Dhammapada (public
   domain), with verse numbers. Saved sayings stay on this phone.
   ========================================================= */

const WISE = [
  { s: 5, zh: '以怨止怨，怨終不息；唯以無怨，怨方止息。此為永恆之理。', en: 'Hatred is never ended by hatred, but by love. This is an eternal law.',
    mz: '以怒回應怒，只會讓怒火更大；唯有善意能讓它平息。', me: 'Answering anger with anger only makes it grow. Kindness is what ends it.',
    rz: '今天我可以原諒誰？', re: 'Who can I forgive today?' },
  { s: 100, zh: '千句無義之言，不如一句帶來平靜的話。', en: 'Better than a thousand empty words is one word that brings peace.',
    mz: '幾句平和、善意的話，勝過長篇大論。', me: 'A few calm, kind words are worth more than a long speech.',
    rz: '今天我可以對誰說一句溫暖的話？', re: 'What kind word can I say to someone today?' },
  { s: 103, zh: '戰勝自己，才是最偉大的勝利。', en: 'The greatest victory is to conquer yourself.',
    mz: '最難克服的對手，是自己的脾氣、煩惱與習慣。', me: 'The hardest opponent is our own temper, worry and habits.',
    rz: '今天我可以輕輕改善哪一個習慣？', re: 'What one habit can I gently improve today?' },
  { s: 204, zh: '健康是最大的禮物，知足是最大的財富，信任是最好的親人。', en: 'Health is the greatest gift, contentment the greatest wealth, trust the best of kin.',
    mz: '身體健康、內心知足、彼此信任，就是真正的富足。', me: 'Being healthy, content and trusted is true richness.',
    rz: '我現在已經擁有什麼值得感恩？', re: 'What am I already grateful for?' },
  { s: 122, zh: '莫輕小善，以為無益；水滴雖微，漸盈大器。', en: 'Do not belittle a small good deed. Drop by drop, the water jar is filled.',
    mz: '小小的善行，日積月累，就成為大善。', me: 'Small acts of kindness, done again and again, become great goodness.',
    rz: '現在我可以做一件什麼小小的善事？', re: 'What small good deed can I do right now?' },
  { s: 51, zh: '如美麗卻無香的花，只說不做的好話，不會結果。', en: 'Like a beautiful flower without fragrance, fine words bear no fruit when not put into practice.',
    mz: '好話要親身做到，才有價值。', me: 'Good words matter only when we live them.',
    rz: '今天我可以把哪一件好事付諸行動？', re: 'Which good thing can I act on today?' },
  { s: 252, zh: '見他人之過易，見己之過難。', en: 'It is easy to see the faults of others, but hard to see our own.',
    mz: '批評別人之前，先溫和而誠實地看看自己。', me: 'Before judging someone, look kindly and honestly at yourself.',
    rz: '我有哪些地方可以默默改進？', re: 'Is there something I can quietly improve in myself?' },
  { s: 81, zh: '如堅石不為風所動，智者不為毀譽所動。', en: 'As a solid rock is not shaken by the wind, the wise are not moved by praise or blame.',
    mz: '內心安定的人，無論被稱讚或被批評，都能保持平靜。', me: 'A steady heart stays calm whether people praise or criticize.',
    rz: '今天無論別人怎麼說，我能保持平靜嗎？', re: 'Can I stay calm today, whatever people say?' },
  { s: 223, zh: '以不怒勝怒，以善勝惡，以施勝吝，以誠勝妄。', en: 'Conquer anger with calm, evil with good, stinginess with giving, and lies with truth.',
    mz: '每一種不好的心，都以相對的美德來化解。', me: 'Each bad quality is best answered by its opposite virtue.',
    rz: '今天我可以在哪裡多付出一點？', re: 'Where can I give a little more today?' },
  { s: 197, zh: '在怨恨者之中，我們無怨而活，何等快樂。', en: 'How happily we live, free from hatred among those who hate.',
    mz: '即使身處困難之中，平靜的心也能帶來快樂。', me: 'A peaceful heart brings happiness, even in a difficult place.',
    rz: '今天我如何為家人帶來平安？', re: 'How can I bring peace to my family today?' },
];

// The same saying all day; a new one each day (local date).
const wiseToday = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / DAY_MS) % WISE.length;
let wiseTab = 'today';
let wiseIdx = null; // the saying on screen (null = today's)
let wiseSpeaking = false;

const getWiseFav = () => { const f = store.get('wiseFav', []); return (Array.isArray(f) ? f : []).filter((s) => WISE.some((w) => w.s === s)); };
const wiseText = (w) => `【每日智慧語】\n「${w.zh}」\n${w.en}\n\n💡 ${w.mz}\n🤔 ${w.rz}\n\n—《法句經》第 ${w.s} 偈 Dhammapada ${w.s}`;

function wiseSpeak(w) {
  if (!canSpeak) { showToast('這支手機不能朗讀\nReading aloud is not available'); return; }
  speechSynthesis.cancel();
  if (wiseSpeaking) { wiseSpeaking = false; redraw(); return; }
  const u = new SpeechSynthesisUtterance(`${w.zh}。${w.mz}。今日省思：${w.rz}`);
  u.lang = 'zh-TW'; u.rate = 0.8;
  u.onend = u.onerror = () => { wiseSpeaking = false; if (currentView() === 'fun-wise') redraw(); };
  wiseSpeaking = true;
  speechSynthesis.speak(u);
  redraw();
}

function wiseCard(i) {
  const w = WISE[i];
  const fav = getWiseFav().includes(w.s);
  const isToday = i === wiseToday();
  const enc = encodeURIComponent(wiseText(w));
  const day = new Intl.DateTimeFormat('zh-TW', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());
  return `
    <section class="dcard wise">
      <p class="wise-day">${isToday ? `${day} · 今日 <span class="en" lang="en">Today</span>` : `${bi('再看一句', 'Another saying')}`}</p>
      <p class="wise-q">「${w.zh}」</p>
      <p class="en wise-qe" lang="en">“${w.en}”</p>
      <div class="wise-box"><p class="wise-h">💡 智慧含意 <span class="en" lang="en">Meaning</span></p><p>${w.mz}</p><p class="en" lang="en">${w.me}</p></div>
      <div class="wise-box think"><p class="wise-h">🤔 今日省思 <span class="en" lang="en">Today's reflection</span></p><p>${w.rz}</p><p class="en" lang="en">${w.re}</p></div>
      <p class="wise-src">《法句經》第 ${w.s} 偈 · Dhammapada ${w.s}</p>
      <button type="button" class="dbtn big" data-wise="speak">${wiseSpeaking ? `⏹ ${bi('停止', 'Stop')}` : `🔊 ${bi('朗讀', 'Read it aloud')}`}</button>
      <div class="drow">
        <button type="button" class="dbtn ghost${fav ? ' wise-on' : ''}" data-wise="fav" data-s="${w.s}" aria-pressed="${fav}">${fav ? '♥' : '♡'} ${bi(fav ? '已收藏' : '收藏', fav ? 'Saved' : 'Save')}</button>
        <button type="button" class="dbtn ghost" data-wise="next">🔄 ${bi('再看一句', 'Another one')}</button>
      </div>
      <a class="action notify line" href="https://line.me/R/share?text=${enc}" target="_blank" rel="noopener" data-say="用 LINE 分享">
        <span class="action-icon" aria-hidden="true">🟢</span>
        <span class="action-text"><span>用 LINE 分享給家人</span><span class="en" lang="en">Share on LINE</span></span>
      </a>
      <a class="action notify wa" href="https://wa.me/?text=${enc}" target="_blank" rel="noopener" data-say="用 WhatsApp 分享">
        <span class="action-icon" aria-hidden="true">💬</span>
        <span class="action-text"><span>用 WhatsApp 分享</span><span class="en" lang="en">Share on WhatsApp</span></span>
      </a>
    </section>`;
}

function wiseRow(i) {
  const w = WISE[i];
  const fav = getWiseFav().includes(w.s);
  return `
    <button type="button" class="dcard wise-row" data-wise="open" data-i="${i}">
      <span class="wise-row-q">${fav ? '<span class="wise-heart" aria-label="已收藏">♥</span> ' : ''}${w.zh}</span>
      <span class="en" lang="en">${w.en}</span>
      <span class="wise-src">${i === wiseToday() ? '今日 Today · ' : ''}Dhammapada ${w.s}</span>
    </button>`;
}

function renderWise() {
  if (wiseIdx === null) wiseIdx = wiseToday();
  const favs = getWiseFav();
  const tab = (id, zh, en) => `<button type="button" data-wise="tab" data-k="${id}" aria-pressed="${wiseTab === id}">${zh} <span class="en" lang="en">${en}</span></button>`;
  let body;
  if (wiseTab === 'all') body = WISE.map((_, i) => wiseRow(i)).join('');
  else if (wiseTab === 'fav') {
    const list = WISE.map((w, i) => (favs.includes(w.s) ? i : -1)).filter((i) => i >= 0);
    body = list.length ? list.map(wiseRow).join('') : `<p class="dempty">${bi('還沒有收藏。看到喜歡的句子，請按「收藏」。', 'Nothing saved yet. Tap "Save" on a saying you like.')}</p>`;
  } else body = wiseCard(wiseIdx);
  dailyPage('🪷', '每日智慧語', 'Daily wise words', 'fun', `
    <div class="ev-tabs wise-tabs" role="group" aria-label="顯示 Show">${tab('today', '今日', 'Today')}${tab('all', '全部', 'All')}${tab('fav', `收藏 (${favs.length})`, 'Saved')}</div>
    ${body}
    <p class="note-box">每天一句簡短的智慧語，取材自早期佛教經典《法句經》（公共領域），以淺白文字改寫。這不是慈濟或寺院的官方出版品。收藏只存在這支手機上。<br><span lang="en">A short saying each day, adapted in plain words from the Dhammapada (public domain). Not an official Tzu Chi or temple publication. Saved sayings stay on this phone.</span></p>`);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-wise]');
  if (!el) return;
  const d = el.dataset;
  const w = WISE[wiseIdx ?? wiseToday()];
  switch (d.wise) {
    case 'tab':
      if (canSpeak) speechSynthesis.cancel(); wiseSpeaking = false;
      wiseTab = d.k; if (d.k === 'today') wiseIdx = wiseToday();
      renderView(); break;
    case 'open': if (canSpeak) speechSynthesis.cancel(); wiseSpeaking = false; wiseIdx = Number(d.i); wiseTab = 'today'; renderView(); break;
    case 'speak': wiseSpeak(w); break;
    case 'next': {
      if (canSpeak) speechSynthesis.cancel(); wiseSpeaking = false;
      wiseIdx = (wiseIdx + 1) % WISE.length;
      renderView(); break;
    }
    case 'fav': {
      const s = Number(d.s), f = getWiseFav();
      const on = !f.includes(s);
      store.set('wiseFav', on ? [...f, s] : f.filter((x) => x !== s));
      say(on ? '已收藏' : '取消收藏');
      redraw(); break;
    }
    default: break;
  }
});

// Leaving the page stops reading and goes back to today's saying next time.
window.addEventListener('hashchange', () => {
  if (currentView() !== 'fun-wise') {
    if (wiseSpeaking && canSpeak) speechSynthesis.cancel();
    wiseSpeaking = false; wiseIdx = null; wiseTab = 'today';
  }
});

DAILY_PAGES['fun-wise'] = renderWise;
