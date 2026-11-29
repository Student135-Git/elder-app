'use strict';

/* 花蓮活動 — built-in copy of events.json, used when the daily list can't be loaded.
   The daily list comes from scripts/update-events.mjs (hualien.travel, 文化部 open data,
   and the bilingual list copied from hualieneventslist.netlify.app). Refresh this copy
   with: node scripts/update-events.mjs && node scripts/build-fallback.mjs */
let EVENTS_UPDATED = "2026-11-29";
let HL_EVENTS = [
 {
  "id": "ht-92",
  "source": "花蓮旅遊網",
  "area": "花蓮市",
  "start": "2026-05-23",
  "end": "2026-11-29",
  "url": "https://hualien.travel/zh-tw/event/92",
  "organizer": "",
  "zh": {
   "kind": "展覽",
   "title": "《花創角色嗨農場》開園啦！",
   "when": "2026/5/23 – 11/29（週二至週日 10:00-18:00，週一公休）",
   "place": "花蓮文化創意園區第七棟"
  },
  "en": {
   "kind": "Exhibition",
   "title": "Character Fun Farm",
   "when": "May 23 – Nov 29, 2026",
   "place": "Hualien Cultural & Creative Industries Park, Building 7"
  }
 },
 {
  "id": "community-yuli-193-market-2026-11-29",
  "source": "curated",
  "area": "玉里鎮",
  "start": "2026-11-29",
  "end": "2026-11-29",
  "url": "https://hualiennow.tw/event/community-yuli-193-market-2026-11-29",
  "organizer": "",
  "zh": {
   "kind": "市集",
   "place": "193部落農民市集",
   "title": "193部落農民市集",
   "when": "2026/11/29 09:00–16:00"
  },
  "en": {
   "kind": "Market",
   "place": "193 Tribe Farmers' Market",
   "title": "193 Tribe Farmers' Market",
   "when": "Nov 29, 2026, 9:00 AM – 4:00 PM"
  }
 },
 {
  "id": "ht-988",
  "source": "花蓮旅遊網",
  "area": "花蓮市",
  "start": "2026-10-31",
  "end": "2026-11-29",
  "url": "https://hualien.travel/zh-tw/event/988",
  "organizer": "花蓮縣政府",
  "zh": {
   "kind": "節慶",
   "title": "2026 花蓮國際石雕藝術季",
   "when": "2026/10/31 – 11/29",
   "place": "你來廣場"
  },
  "en": {
   "kind": "Festival",
   "title": "2026 Hualien International Stone Sculpture Festival",
   "when": "Oct 31 – Nov 29, 2026",
   "place": "Nilai Plaza, Hualien Cultural Affairs Bureau park"
  }
 },
 {
  "id": "north-23-5-art-restoration-exhibit-2026",
  "source": "curated",
  "area": "花蓮市",
  "start": "2026-11-14",
  "end": "2026-11-29",
  "url": "https://hualiennow.tw/event/north-23-5-art-restoration-exhibit-2026",
  "organizer": "",
  "zh": {
   "kind": "展覽",
   "place": "花蓮美術館二樓I廳",
   "title": "北緯 23.5°的藝術交會~大師、流水線與花蓮人的修復因緣展",
   "when": "2026/11/14 – 11/29"
  },
  "en": {
   "kind": "Exhibition",
   "place": "Hualien Art Museum, 2F Hall I",
   "title": "Art at 23.5°N: Masters, the Assembly Line and Hualien's Restoration Stories",
   "when": "Nov 14 – Nov 29, 2026"
  }
 },
 {
  "id": "hualien-choir-the-journey-2026",
  "source": "curated",
  "area": "壽豐鄉",
  "start": "2026-11-29",
  "end": "2026-11-29",
  "url": "https://hualiennow.tw/event/hualien-choir-the-journey-2026",
  "organizer": "",
  "zh": {
   "kind": "音樂",
   "place": "國立東華大學藝術學院音樂廳",
   "title": "花蓮合唱團《旅 The Journey》",
   "when": "2026/11/29 14:30"
  },
  "en": {
   "kind": "Music",
   "place": "NDHU College of Arts Concert Hall",
   "title": "Hualien Choir: The Journey",
   "when": "Nov 29, 2026, 2:30 PM"
  }
 },
 {
  "id": "community-niang-market-2026-11-29",
  "source": "curated",
  "area": "花蓮市",
  "start": "2026-11-29",
  "end": "2026-11-29",
  "url": "https://hualiennow.tw/event/community-niang-market-2026-11-29",
  "organizer": "",
  "zh": {
   "kind": "市集",
   "place": "花蓮文化創意產業園區・第7棟簷廊",
   "title": "釀市集",
   "when": "2026/11/29 11:00–17:00"
  },
  "en": {
   "kind": "Market",
   "place": "Hualien Cultural & Creative Industries Park, Building 7 arcade",
   "title": "Niang Market",
   "when": "Nov 29, 2026, 11:00 AM – 5:00 PM"
  }
 },
 {
  "id": "ht-168",
  "source": "花蓮旅遊網",
  "area": "秀林鄉",
  "start": "2026-04-25",
  "end": "2026-12-12",
  "url": "https://hualien.travel/zh-tw/event/168",
  "organizer": "",
  "zh": {
   "kind": "音樂",
   "title": "2026 太魯閣部落音樂會系列活動",
   "when": "2026/4/25 – 12/12（10:00－15:30）",
   "place": "太魯閣臺地"
  },
  "en": {
   "kind": "Music",
   "title": "2026 Taroko Tribal Concert Series",
   "when": "Apr 25 – Dec 12, 2026",
   "place": "Taroko Terrace"
  }
 },
 {
  "id": "yanliao-east-coast-trip-2026",
  "source": "curated",
  "area": "壽豐鄉",
  "start": "2026-01-01",
  "end": "2026-12-15",
  "url": "https://hualiennow.tw/event/yanliao-east-coast-trip-2026",
  "organizer": "",
  "zh": {
   "kind": "活動",
   "place": "花蓮遊客中心（鹽寮）",
   "title": "2026花現東海岸小旅行",
   "when": "2026/1/1 – 12/15"
  },
  "en": {
   "kind": "Event",
   "place": "Hualien Visitor Center (Yanliao)",
   "title": "2026 East Coast Mini Trips",
   "when": "Jan 1 – Dec 15, 2026"
  }
 },
 {
  "id": "east-coast-hai-pai-2026",
  "source": "curated",
  "area": "豐濱鄉",
  "start": "2026-01-01",
  "end": "2026-12-31",
  "url": "https://hualiennow.tw/event/east-coast-hai-pai-2026",
  "organizer": "",
  "zh": {
   "kind": "活動",
   "place": "東海岸部落（北起花蓮水璉，南迄台東都蘭）",
   "title": "2026 一烈！海派過生活",
   "when": "2026/1/1 – 12/31"
  },
  "en": {
   "kind": "Event",
   "place": "East coast tribes (Shuilian, Hualien to Dulan, Taitung)",
   "title": "2026 Yi-Lie! Hai-Pai Coastal Living",
   "when": "Jan 1 – Dec 31, 2026"
  }
 },
 {
  "id": "moc-6aa6541f26b324165c32e3d0",
  "source": "文化部",
  "area": "花蓮市",
  "start": "2026-09-13",
  "end": "2026-12-31",
  "url": "https://www.hccc.gov.tw/",
  "organizer": "花蓮縣文化局",
  "zh": {
   "kind": "節慶",
   "title": "2026太平洋左岸藝術季",
   "when": "2026/9/13 – 12/31",
   "place": "花蓮市"
  },
  "en": {
   "kind": "Festival",
   "title": "2026太平洋左岸藝術季",
   "when": "Sep 13 – Dec 31, 2026",
   "place": "Hualien City, Hualien"
  }
 },
 {
  "id": "moc-69ba56f426b3242a48a9dc4d",
  "source": "文化部",
  "area": "花蓮市",
  "start": "2026-03-14",
  "end": "2026-12-31",
  "url": "https://www.facebook.com/share/p/1BhThkzGAU/",
  "organizer": "花蓮縣文化局",
  "zh": {
   "kind": "展覽",
   "title": "花蓮的野性讀本- 巡迴書展暨講座計畫",
   "when": "2026/3/14 – 12/31",
   "place": "花蓮縣十三鄉鎮圖書館"
  },
  "en": {
   "kind": "Exhibition",
   "title": "花蓮的野性讀本- 巡迴書展暨講座計畫",
   "when": "Mar 14 – Dec 31, 2026",
   "place": "Hualien City, Hualien"
  }
 },
 {
  "id": "ht-16",
  "source": "花蓮旅遊網",
  "area": null,
  "start": "2026-05-05",
  "end": "2026-12-31",
  "url": "https://hualien.travel/zh-tw/event/16",
  "organizer": "花蓮縣政府",
  "zh": {
   "kind": "工作坊",
   "title": "花蓮森呼吸．給自己一段看海的假期",
   "when": "2026/5/5 – 12/31",
   "place": "花蓮縣"
  },
  "en": {
   "kind": "Workshop",
   "title": "花蓮森呼吸．給自己一段看海的假期",
   "when": "May 5 – Dec 31, 2026",
   "place": "Hualien"
  }
 },
 {
  "id": "ht-1120",
  "source": "花蓮旅遊網",
  "area": "花蓮市",
  "start": "2026-11-29",
  "end": "2027-01-04",
  "url": "https://hualien.travel/zh-tw/event/1120",
  "organizer": "花蓮縣政府",
  "zh": {
   "kind": "活動",
   "title": "2026 花蓮幸福聖誕城系列｜山海共響・聖誕巡禮",
   "when": "2026/11/29 – 2027/1/4（亮燈時間｜每晚 17:00–22:00）",
   "place": "花蓮縣各鄉鎮"
  },
  "en": {
   "kind": "Event",
   "title": "2026 Hualien Christmas City: Mountain & Sea Christmas Tour",
   "when": "Nov 29, 2026 – Jan 4, 2027",
   "place": "Townships across Hualien County"
  }
 },
 {
  "id": "moc-6aeaf13f26b3245efc753784",
  "source": "文化部",
  "area": "花蓮市",
  "start": "2026-10-31",
  "end": "2027-01-24",
  "url": "https://www.hccc.gov.tw/",
  "organizer": "花蓮縣文化局",
  "zh": {
   "kind": "展覽",
   "title": "「青年石雕創作營成果展」2026花蓮國際石雕藝術季",
   "when": "2026/10/31 – 2027/1/24",
   "place": "花蓮美術館C展廳"
  },
  "en": {
   "kind": "Exhibition",
   "title": "「青年石雕創作營成果展」2026花蓮國際石雕藝術季",
   "when": "Oct 31, 2026 – Jan 24, 2027",
   "place": "Hualien City, Hualien"
  }
 },
 {
  "id": "moc-6ae1b49026b3245efc753733",
  "source": "文化部",
  "area": "花蓮市",
  "start": "2026-10-31",
  "end": "2027-01-24",
  "url": "https://forms.gle/fmxDLs8X6L6JSKtU6",
  "organizer": "花蓮縣文化局",
  "zh": {
   "kind": "展覽",
   "title": "「石的詩意：地底、表層與回聲」2026花蓮國際石雕藝術季藝術洄家",
   "when": "2026/10/31 – 2027/1/24",
   "place": "花蓮美術館A B D展廳"
  },
  "en": {
   "kind": "Exhibition",
   "title": "The Poetics of Stone: Underground, Surface and Echo",
   "when": "Oct 31, 2026 – Jan 24, 2027",
   "place": "Hualien Art Museum, Halls A, B & D"
  }
 },
 {
  "id": "moc-6aeaf13f26b3245efc753786",
  "source": "文化部",
  "area": "花蓮市",
  "start": "2026-10-31",
  "end": "2027-01-24",
  "url": "https://www.hccc.gov.tw/",
  "organizer": "花蓮縣文化局",
  "zh": {
   "kind": "展覽",
   "title": "2026花蓮國際石雕藝術季主題特展《化生 Co-Becoming》",
   "when": "2026/10/31 – 2027/1/24",
   "place": "花蓮縣石雕博物館(大廳、第一企劃室)"
  },
  "en": {
   "kind": "Exhibition",
   "title": "Stone Sculpture Festival Theme Exhibition: Co-Becoming",
   "when": "Oct 31, 2026 – Jan 24, 2027",
   "place": "Hualien Stone Sculpture Museum"
  }
 },
 {
  "id": "ht-1119",
  "source": "花蓮旅遊網",
  "area": "壽豐鄉",
  "start": "2026-11-28",
  "end": "2027-01-31",
  "url": "https://hualien.travel/zh-tw/event/1119",
  "organizer": "交通部觀光署花東縱谷國家風景區管理處",
  "zh": {
   "kind": "節慶",
   "title": "2026 花蓮鯉魚潭水岸光影節",
   "when": "2026/11/28 – 2027/1/31（點燈時間｜每日18:00－22:00）",
   "place": "潭北遊客中心周邊"
  },
  "en": {
   "kind": "Festival",
   "title": "2026 Liyu Lake Waterfront Light Festival",
   "when": "Nov 28, 2026 – Jan 31, 2027",
   "place": "Liyu Lake"
  }
 },
 {
  "id": "ht-1123",
  "source": "花蓮旅遊網",
  "area": "秀林鄉",
  "start": "2026-12-05",
  "end": "2026-12-05",
  "url": "https://hualien.travel/zh-tw/event/1123",
  "organizer": "內政部國家公園署太魯閣國家公園管理處",
  "zh": {
   "kind": "音樂",
   "title": "2026 太魯閣峽谷藝術音樂季",
   "when": "2026/12/5",
   "place": "富世291號（太魯閣臺地）"
  },
  "en": {
   "kind": "Music",
   "title": "2026 太魯閣峽谷藝術音樂季",
   "when": "Dec 5, 2026",
   "place": "Xiulin, Hualien"
  }
 },
 {
  "id": "hualien-christmas-2026-guangfu-fuli",
  "source": "curated",
  "area": "光復鄉",
  "start": "2026-12-12",
  "end": "2026-12-13",
  "url": "https://hualiennow.tw/event/hualien-christmas-2026-guangfu-fuli",
  "organizer": "",
  "zh": {
   "kind": "市集",
   "place": "光復：天主教會大馬堂區聖保祿歸化堂；富里：富里車站站前藝文公園",
   "title": "2026 花蓮幸福聖誕城「山海共響・聖誕尋禮」光復・富里聖誕市集",
   "when": "2026/12/12 – 12/13"
  },
  "en": {
   "kind": "Market",
   "place": "Guangfu: St. Paul Catholic Church; Fuli: Fuli Station Arts Park",
   "title": "2026 Hualien Christmas City: Guangfu & Fuli Christmas Market",
   "when": "Dec 12 – Dec 13, 2026"
  }
 },
 {
  "id": "walk-winter-2026",
  "source": "curated",
  "area": "花蓮市",
  "start": "2026-12-13",
  "end": "2026-12-13",
  "url": "https://culture-tourism.hualien.gov.tw/activity_dt.php?id=109",
  "organizer": "",
  "zh": {
   "kind": "運動",
   "place": "花蓮市太平洋公園曙光廣場（沙灘排球場前綠地）",
   "title": "2026冬季 愛花蓮 山海漫步走",
   "when": "2026/12/13 14:00–17:00"
  },
  "en": {
   "kind": "Sports",
   "place": "Pacific Park Dawn Plaza, Hualien City (green by the beach volleyball courts)",
   "title": "2026 Winter Love Hualien Mountain & Sea Walk",
   "when": "Dec 13, 2026, 2:00 – 5:00 PM"
  }
 },
 {
  "id": "moc-6aec434c26b3245efc753791",
  "source": "文化部",
  "area": "花蓮市",
  "start": "2026-12-19",
  "end": "2026-12-19",
  "url": "https://www.hccc.gov.tw/",
  "organizer": "花蓮縣文化局",
  "zh": {
   "kind": "音樂",
   "title": "2026洄瀾藝術節  夢回心聲・唱響洄瀾",
   "when": "2026/12/19",
   "place": "花蓮縣立中正體育館"
  },
  "en": {
   "kind": "Music",
   "title": "2026 Hualien Arts Festival: Singalong Hualien",
   "when": "Dec 19, 2026",
   "place": "Hualien County Zhongzheng Stadium"
  }
 },
 {
  "id": "ht-1121",
  "source": "花蓮旅遊網",
  "area": "光復鄉",
  "start": "2026-12-26",
  "end": "2026-12-26",
  "url": "https://hualien.travel/zh-tw/event/1121",
  "organizer": "農村發展及水土保持署",
  "zh": {
   "kind": "節慶",
   "title": "山海農村派對｜農村集章・漫遊花蓮",
   "when": "2026/12/26",
   "place": "大農大富平地森林園區"
  },
  "en": {
   "kind": "Festival",
   "title": "山海農村派對｜農村集章・漫遊花蓮",
   "when": "Dec 26, 2026",
   "place": "Guangfu, Hualien"
  }
 }
];
