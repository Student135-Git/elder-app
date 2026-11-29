#!/usr/bin/env node
/* =========================================================
   Daily update of the Hualien events list (樂 → 花蓮活動).
   Runs on GitHub Actions every morning (.github/workflows/update-events.yml)
   and writes events.json, which the app loads.

   Sources, all public:
   1. 花蓮旅遊網 hualien.travel — Hualien County Government tourism site,
      活動年曆 (events calendar) for this year and next.
   2. 文化部 open data (cloud.culture.tw) — the Ministry of Culture's arts
      listings; only events located in Hualien are kept.
   3. data/curated-events.json — the hand-checked bilingual list copied from
      hualieneventslist.netlify.app. Used for English text, and for events
      the two official sources don't list.

   Safe by design: if no source answers, the old events.json is kept.
   Run by hand:  node scripts/update-events.mjs
   ========================================================= */
import { readFile, writeFile } from 'node:fs/promises';

const OUT = new URL('../events.json', import.meta.url);
const CURATED = new URL('../data/curated-events.json', import.meta.url);
const UA = 'elder-app events updater (https://student135-git.github.io/elder-app/; once a day)';
const TOWNS = ['秀林鄉', '新城鄉', '花蓮市', '吉安鄉', '壽豐鄉', '鳳林鎮', '萬榮鄉', '光復鄉', '豐濱鄉', '瑞穗鄉', '玉里鎮', '卓溪鄉', '富里鄉'];
const TOWN_EN = { 秀林鄉: 'Xiulin', 新城鄉: 'Xincheng', 花蓮市: 'Hualien City', 吉安鄉: "Ji'an", 壽豐鄉: 'Shoufeng', 鳳林鎮: 'Fenglin', 萬榮鄉: 'Wanrong', 光復鄉: 'Guangfu', 豐濱鄉: 'Fengbin', 瑞穗鄉: 'Ruisui', 玉里鎮: 'Yuli', 卓溪鄉: 'Zhuoxi', 富里鄉: 'Fuli' };

// Taiwan date (UTC+8), as YYYY-MM-DD.
const twToday = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const TODAY = twToday();

async function get(url, type = 'text') {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: type === 'json' ? 'application/json' : 'text/html' } });
  if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
  return type === 'json' ? r.json() : r.text();
}

/* ---------- shared helpers ---------- */
const KINDS = [
  ['family', '親子', 'Family', /親子|兒童|孩童|角色|農場|美人魚|family|kids/i],
  ['exhibition', '展覽', 'Exhibition', /展覽|特展|美術館|博物館|藝廊|展出|成果展|文件展|書展|exhibit|museum|gallery/i],
  ['music', '音樂', 'Music', /音樂|演唱|演奏|音樂會|合唱|樂團|歌|concert|music|choir/i],
  ['workshop', '工作坊', 'Workshop', /工作坊|課程|講座|研習|體驗|workshop|class|lecture/i],
  ['market', '市集', 'Market', /市集|農夫|美食|小農|market|food/i],
  ['sports', '運動', 'Sports', /馬拉松|路跑|健走|自行車|單車|登山|漫步|泳|運動|marathon|run|walk|cycling|hike/i],
  ['festival', '節慶', 'Festival', /節|季|祭|嘉年華|聖誕|跨年|光影|燈|派對|festival|carnival|christmas|party/i],
];
// The title decides; the description is only used when the title says nothing.
function kindOf(title, more = '') {
  const k = KINDS.find(([, , , re]) => re.test(title)) || KINDS.find(([, , , re]) => re.test(more));
  return k ? { zh: k[1], en: k[2] } : { zh: '活動', en: 'Event' };
}
const townIn = (text) => TOWNS.find((t) => text.includes(t)) || null;
const ymdOf = (s) => String(s || '').slice(0, 10).replace(/\//g, '-');
function whenZh(a, b) {
  const f = (d) => { const [y, m, dd] = d.split('-').map(Number); return `${y}/${m}/${dd}`; };
  return !b || a === b ? f(a) : `${f(a)} – ${a.slice(0, 4) === b.slice(0, 4) ? f(b).slice(5) : f(b)}`;
}
function whenEn(a, b) {
  const f = (d, year) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
  if (!b || a === b) return f(a, true);
  return a.slice(0, 4) === b.slice(0, 4) ? `${f(a)} – ${f(b, true)}` : `${f(a, true)} – ${f(b, true)}`;
}
// Title without years, brackets, spaces and punctuation, for spotting the same event twice.
const core = (t) => String(t || '').replace(/20\d\d(-20\d\d)?/g, '').replace(/[\s《》「」『』【】()（）|｜:：.．・·,，、!！?？\-–—~～"'“”]/g, '').replace(/花蓮縣?|系列活動|活動/g, '').toLowerCase();
// One title contains the other and they are about the same length, so a festival and
// one exhibition inside it ("石雕藝術季" vs "石的詩意…石雕藝術季") stay separate.
// `sameStart` relaxes the length rule for two listings starting on the same day.
// Returns how alike two titles are (0 = different event, up to 1).
function sameEvent(a, b, sameStart = false) {
  const x = core(a), y = core(b);
  if (x.length < 4 || y.length < 4) return 0;
  if (!(x.includes(y) || y.includes(x))) return 0;
  const ratio = Math.min(x.length, y.length) / Math.max(x.length, y.length);
  return ratio >= 0.6 || (sameStart && ratio >= 0.45) ? ratio : 0;
}
// The listing in `list` most like `e` (dates must overlap), or null.
function bestTwin(list, e) {
  let best = null, score = 0;
  for (const o of list) {
    if (e.start && o.start && !(o.start <= e.end && e.start <= o.end)) continue;
    const v = sameEvent(o.zh.title, e.zh.title, o.start === e.start);
    if (v > score) { best = o; score = v; }
  }
  return best;
}
const notAnEvent = /得獎名單|名單|清單|公告|徵件|徵選|招募|報名表|簡章/;
const tidyTitle = (t) => t.replace(/s*節目總表s*$/, '').replace(/s{2,}/g, ' ').trim();

/* ---------- 1. hualien.travel 活動年曆 ---------- */
async function fromHualienTravel() {
  const year = Number(TODAY.slice(0, 4));
  const pages = [`https://hualien.travel/zh-tw/events/${year}/`, `https://hualien.travel/zh-tw/events/${year + 1}/`];
  const out = [];
  for (const url of pages) {
    let html;
    try { html = await get(url); } catch (e) { console.warn('skip', e.message); continue; }
    const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!m) { console.warn('no data in', url); continue; }
    const list = JSON.parse(m[1])?.props?.pageProps?.data || [];
    for (const e of list) {
      const start = ymdOf(e.date_begin), end = ymdOf(e.date_end);
      if (!start || end < TODAY || e.undecided || notAnEvent.test(e.title)) continue;
      const geo = (e.geographies || []).find((g) => g.county === '花蓮縣') || {};
      const area = TOWNS.includes(geo.district) ? geo.district : townIn(`${e.title} ${geo.address || ''}`);
      const place = [geo.district && !TOWNS.includes(geo.district) ? geo.district : '', geo.address || ''].filter(Boolean).join(' ') || (area ? area : '花蓮縣');
      const k = kindOf(e.title, (e.description || '').slice(0, 200));
      const note = (e.start_comment || '').replace(/\s+/g, ' ').trim();
      out.push({
        id: `ht-${e.id}`, source: '花蓮旅遊網', area, start, end,
        url: `https://hualien.travel${e.url}`,
        organizer: e.organization || '',
        zh: { kind: k.zh, title: tidyTitle(e.title), when: whenZh(start, end) + (note ? `（${note}）` : ''), place },
        en: { kind: k.en, title: '', when: whenEn(start, end), place: area ? `${TOWN_EN[area]}, Hualien` : 'Hualien' },
      });
    }
  }
  return out;
}

/* ---------- 2. 文化部 open data ---------- */
async function fromCultureMinistry() {
  const cats = [1, 2, 3, 4, 5, 6, 7, 8, 11, 15, 17, 19];
  const out = [];
  for (const c of cats) {
    let list;
    try { list = await get(`https://cloud.culture.tw/frontsite/trans/SearchShowAction.do?method=doFindTypeJ&category=${c}`, 'json'); }
    catch (e) { console.warn('skip culture category', c, e.message); continue; }
    for (const e of list) {
      const shows = (e.showInfo || []).filter((s) => /花蓮/.test(`${s.location || ''}${s.locationName || ''}`));
      if (!shows.length || notAnEvent.test(e.title)) continue;
      const start = ymdOf(e.startDate), end = ymdOf(e.endDate || e.startDate);
      if (!start || end < TODAY) continue;
      const s = shows[0];
      const area = townIn(`${s.location} ${s.locationName}`) || (/^花蓮市/.test(s.location || '') ? '花蓮市' : null);
      const k = kindOf(e.title, s.locationName || '');
      const time = (s.time || '').slice(11, 16);
      out.push({
        id: `moc-${e.UID}`, source: '文化部', area, start, end,
        url: e.sourceWebPromote || e.webSales || 'https://www.hccc.gov.tw/',
        organizer: e.sourceWebName || '',
        zh: { kind: k.zh, title: tidyTitle(e.title), when: whenZh(start, end) + (start === end && time && time !== '00:00' ? ` ${time}` : ''), place: s.locationName || s.location || '' },
        en: { kind: k.en, title: '', when: whenEn(start, end), place: area ? `${TOWN_EN[area]}, Hualien` : 'Hualien' },
      });
    }
  }
  return out;
}

/* ---------- 3. curated bilingual list ---------- */
async function curated() {
  try {
    const d = JSON.parse(await readFile(CURATED, 'utf8'));
    return (d.events || []).map((e) => ({
      id: e.id, source: 'curated', area: townIn(e.area || '') || null, start: e.start || null, end: e.end || e.start || null,
      url: e.url || '', organizer: '', zh: e.zh, en: e.en,
    })).filter((e) => !e.end || e.end >= TODAY);
  } catch { return []; }
}

/* ---------- merge ---------- */
function merge(official, extra) {
  const out = [];
  for (const e of official) {
    const twin = bestTwin(out, e);
    if (twin) { if (!twin.organizer && e.organizer) twin.organizer = e.organizer; continue; }
    out.push(e);
  }
  for (const c of extra) {
    const twin = bestTwin(out, c);
    if (twin) {
      // Same event: keep the official dates, borrow the English text.
      if (!twin.en.title) twin.en.title = c.en.title;
      twin.zh.kind = c.zh.kind; twin.en.kind = c.en.kind; // hand-checked type
      if (c.en.place && /,\s*Hualien$|^Hualien$/.test(twin.en.place)) twin.en.place = c.en.place;
      if (!twin.area && c.area) twin.area = c.area;
      continue;
    }
    out.push(c); // events only the curated list has (markets, concerts…)
  }
  for (const e of out) {
    if (!e.en.title) e.en.title = e.zh.title; // no English name published
    // One name per type, so the type filter has no near-duplicates.
    const k = KINDS.find(([, zh]) => e.zh.kind.includes(zh)) || KINDS.find(([, , , re]) => re.test(e.zh.kind));
    e.zh.kind = k ? k[1] : '活動'; e.en.kind = k ? k[2] : 'Event';
  }
  const key = (e) => (e.start ? (e.start > TODAY ? e.start : TODAY) + (e.end || '') : '9999');
  return out.sort((a, b) => key(a).localeCompare(key(b)) || a.zh.title.localeCompare(b.zh.title, 'zh'));
}

/* ---------- run ---------- */
const [ht, moc, cur] = await Promise.all([
  fromHualienTravel().catch((e) => { console.warn('hualien.travel failed:', e.message); return []; }),
  fromCultureMinistry().catch((e) => { console.warn('culture ministry failed:', e.message); return []; }),
  curated(),
]);
console.log(`hualien.travel ${ht.length} · 文化部 ${moc.length} · curated ${cur.length}`);
if (!ht.length && !moc.length) {
  console.error('No official source answered — keeping the existing events.json.');
  process.exit(0);
}
const events = merge([...ht, ...moc], cur);

let old = null;
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* first run */ }
if (old && JSON.stringify(old.events) === JSON.stringify(events)) {
  console.log(`No change (${events.length} events).`);
  process.exit(0);
}
await writeFile(OUT, JSON.stringify({
  updated: TODAY,
  sources: ['https://hualien.travel/zh-tw/events/', 'https://cloud.culture.tw (文化部)', 'https://hualieneventslist.netlify.app/'],
  events,
}, null, 1) + '\n');
console.log(`Wrote ${events.length} events.`);
