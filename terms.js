'use strict';

/* =========================================================
   使用條款 Terms and conditions (#terms)
   The English text follows ASD-STE100 (Simplified Technical
   English): short sentences, one idea in each sentence, active
   voice, simple words, and WARNING / CAUTION for safety items.
   The Chinese text uses the same plain style.
   The page shows the Traditional Chinese text only; the English
   text stays here as the STE source for each term.
   To change a term: edit TERMS below and change TERMS_DATE.
   ========================================================= */

const TERMS_DATE = '2026-11-30';

// [icon, zh title, en title, [[zh, en], ...], kind]  kind: 'warn' | 'caution' | undefined
const TERMS = [
  ['📱', '關於這個 App', 'About this app', [
    ['「生活助手」是一個網站 App，幫助花蓮縣的長者處理每天的事情。', '生活助手 is a web app. It helps older persons in Hualien County with daily tasks.'],
    ['這是一個學校專案，不是政府、醫院或公司的服務。', 'This app is a school project. It is not a service of the government, a hospital or a company.'],
    ['使用這個 App，就表示您同意這些條款。如果您不同意，請不要使用這個 App。', 'When you use this app, you agree to these terms. If you do not agree, do not use this app.'],
  ]],
  ['🚑', '緊急狀況', 'Emergencies', [
    ['有緊急狀況時，請馬上打 119。', 'In an emergency, call 119 immediately.'],
    ['不要等這個 App 的提醒、訊息或預約。', 'Do not wait for a reminder, a message or a booking from this app.'],
    ['這個 App 不會自動幫您叫救護車，也不會通知警察。', 'This app does not call an ambulance for you. It does not tell the police.'],
  ], 'warn'],
  ['💊', '健康和藥', 'Health and medicine', [
    ['這個 App 不是醫生，也不給醫療建議。', 'This app is not a doctor. It does not give medical advice.'],
    ['吃藥請照醫生和藥師的指示。App 的提醒只是幫您記得。', 'Take medicine as your doctor and pharmacist tell you. The reminders in the app only help you remember.'],
    ['菜單、運動和健康知識只是參考。有問題請問醫生。', 'The menus, exercises and health tips are for information only. If you have a question, ask your doctor.'],
    ['「看診預約」不會向醫院掛號。掛號請用醫院的網站或電話。', 'My appointments does not book with the hospital. To book, use the website or the telephone of the hospital.'],
  ], 'caution'],
  ['🔔', '提醒和通知', 'Reminders and notifications', [
    ['提醒可能會晚到，也可能沒有出現。', 'A reminder can come late. Sometimes a reminder does not come.'],
    ['手機通知只在 App 開著或在背景時出現。', 'Phone notifications come only when the app is open or in the background.'],
    ['如果需要一定響的提醒，請用手機的行事曆或鬧鐘。', 'If you must have a reminder, use the calendar or the alarm on your phone.'],
    ['您可以隨時關掉通知。', 'You can stop the notifications at any time.'],
  ]],
  ['👤', '您的帳號', 'Your account', [
    ['預約打掃和陪伴散步要有帳號。', 'You must have an account to book cleaning or a walk.'],
    ['請自己保管密碼，不要告訴別人。', 'Keep your password safe. Do not tell your password to other persons.'],
    ['新密碼至少要 6 個字。密碼連續錯 5 次，帳號會鎖 10 分鐘。', 'A new password must have 6 or more characters. After 5 wrong passwords, the account locks for 10 minutes.'],
    ['我們把帳號名稱、加密後的密碼和志工積分存在 Supabase 資料庫。我們看不到您的密碼。', 'We keep your account name, a coded copy of your password and your volunteer points in a Supabase database. We cannot see your password.'],
    ['您可以在「我的帳號」修改密碼、登出或刪除帳號。刪除後不能復原。', 'In My account, you can change your password, sign out or delete your account. You cannot get a deleted account back.'],
  ]],
  ['💾', '存在您手機上的資料', 'Data on your phone', [
    ['這個 App 把您的設定、藥、看診、預約、行程、購物和家人聯絡方式存在這支手機上。', 'This app keeps your settings, medicines, appointments, bookings, trips, orders and family contacts on this phone.'],
    ['這些資料不會送到我們的伺服器。', 'This data does not go to our server.'],
    ['如果您清除瀏覽器資料或換手機，這些資料會不見。', 'If you clear the browser data or change your phone, you lose this data.'],
    ['請不要在別人也用的手機上存重要的個人資料。', 'Do not keep important personal data on a phone that other persons use.'],
  ]],
  ['🌐', '會送到其他服務的資料', 'Data that goes to other services', [
    ['帳號：名稱和加密後的密碼送到 Supabase。', 'Account: your name and the coded password go to Supabase.'],
    ['地圖：您打的地址會送到 Google 地圖，才能顯示位置。', 'Maps: the address that you type goes to Google Maps. This shows the location on the map.'],
    ['訊息：您按 LINE、WhatsApp 或電子郵件時，App 會打開那個 App。訊息由您自己按「傳送」。', 'Messages: when you push LINE, WhatsApp or Email, the app opens that app. You push Send yourself.'],
    ['電話：您按「撥打」時，手機會打電話。', 'Calls: when you push Call, your phone makes the call.'],
    ['這些服務有它們自己的條款和隱私規定。', 'These services have their own terms and privacy rules.'],
  ]],
  ['📍', '位置', 'Location', [
    ['只有您允許時，App 才會用您的位置。', 'The app uses your location only if you agree.'],
    ['位置只用來找您的鄉鎮，不會存下來，也不會送出去。', 'The app uses the location only to find your township. It does not keep or send the location.'],
    ['請自己確認地址是正確的。', 'Make sure that the address is correct.'],
  ]],
  ['🛒', '日用品和購物', 'Daily supplies and orders', [
    ['App 裡的價格是範例，不是真的價格。', 'The prices in the app are examples. They are not real prices.'],
    ['「確認購買」不會付錢，也不會寄東西給您。它只會記下清單，讓您通知家人。', 'Confirm purchase does not pay and does not send items to you. It only keeps a list, so that you can tell your family.'],
  ]],
  ['🚕', '交通、打掃和陪伴', 'Rides, cleaning and walks', [
    ['「預約交通」不會幫您叫車。要叫車，請按「撥打叫車」打電話。', 'Book a ride does not get a car for you. To get a car, push Call for the ride.'],
    ['打掃和陪伴散步的時間要照 App 寫的規定。預約的日子是明天。', 'Cleaning and walks follow the times that the app shows. The booking is for the next day.'],
    ['志工和司機不是我們的員工。請注意自己的安全。', 'Volunteers and drivers are not our employees. Be careful about your safety.'],
  ]],
  ['🎪', '活動和其他資訊', 'Events and other information', [
    ['花蓮活動每天從花蓮縣政府觀光網站和文化部開放資料更新。', 'Each day, the app gets the Hualien events from the Hualien County tourism website and the Ministry of Culture open data.'],
    ['活動可能改時間或取消。出發前請先問主辦單位。', 'An event can change or stop. Before you go, ask the organizer.'],
    ['每日智慧語改寫自《法句經》，不是慈濟或寺院的官方內容。', 'The daily wise words come from the Dhammapada in simple words. They are not official text of Tzu Chi or a temple.'],
  ]],
  ['🏢', 'NGO 組織帳號', 'NGO accounts', [
    ['NGO 要先申請帳號。我們確認組織以後，帳號才能發布志工活動。', 'An NGO must apply for an account. The account can publish volunteer work only after we check the organization.'],
    ['NGO 要提供組織名稱、Email 和電話。這些資料會和活動一起送到 KindWorld。', 'The NGO gives its name, email and telephone number. This data goes to KindWorld with the volunteer work.'],
    ['NGO 要確定活動內容正確、安全，並照顧參加的志工。', 'The NGO must make sure that the volunteer work is correct and safe. The NGO is responsible for its volunteers.'],
    ['志工在 KindWorld 報名。KindWorld 有它自己的條款。', 'Volunteers sign up in KindWorld. KindWorld has its own terms.'],
    ['如果活動不正確或不安全，我們可以刪除活動或停用帳號。', 'If the work is not correct or not safe, we can delete it or stop the account.'],
  ]],
  ['⚖️', '我們的責任', 'Our responsibility', [
    ['我們盡力讓 App 正常運作，但不能保證它一直沒有錯誤或一直可以用。', 'We try to keep the app correct and available. We cannot make sure that it always has no errors or always works.'],
    ['因為使用這個 App 造成的損失，我們不負責，法律另有規定的除外。', 'We are not responsible for damage or loss that comes from the use of this app, unless the law tells otherwise.'],
    ['這些條款適用中華民國（台灣）的法律。', 'The laws of Taiwan (R.O.C.) apply to these terms.'],
  ]],
  ['📝', '條款的變更', 'Changes to these terms', [
    ['我們可能會改這些條款。改了以後，這一頁上面的日期也會改。', 'We can change these terms. When we change them, we change the date at the top of this page.'],
    ['改了以後繼續使用 App，就表示您同意新的條款。', 'If you use the app after a change, you agree to the new terms.'],
  ]],
  ['✉️', '聯絡我們', 'Speak to us', [
    ['有問題、忘記密碼或發現錯誤，請到 GitHub 的問題回報頁面留言。', 'Write to us on the GitHub Issues page. Use it for questions, errors or a lost password.'],
  ]],
];

function renderTerms() {
  setHeader('使用條款', true, 'terms', 'shop');
  app.className = '';
  app.innerHTML = `<header class="page-head">
      <span class="head-mark" aria-hidden="true">📜</span>
      <div aria-hidden="true"><p class="head-zh">使用條款</p></div>
    </header>
    <div class="dwrap terms" lang="zh-Hant-TW">
      <p class="dlead">生效日期：${TERMS_DATE}</p>
      <p class="note-box">請慢慢讀。每一條都很短。</p>
      ${TERMS.map(([icon, zh, , items, kind], i) => `
        <section class="dcard terms-sec${kind ? ' ' + kind : ''}" id="terms-${i + 1}">
          ${kind ? `<p class="terms-flag">${kind === 'warn' ? '⚠️ 警告' : '⚠️ 注意'}</p>` : ''}
          <h2 class="terms-h"><span class="terms-n">${i + 1}</span><span aria-hidden="true">${icon}</span> ${zh}</h2>
          <ol class="terms-list">${items.map(([z]) => `<li>${z}</li>`).join('')}</ol>
          ${i === TERMS.length - 1 ? `<a class="dbtn ghost" href="https://github.com/Student135-Git/elder-app/issues" target="_blank" rel="noopener">💬 GitHub 問題回報頁面 ↗</a>` : ''}
        </section>`).join('')}
      <a class="dbtn" href="#">回首頁</a>
    </div>`;
}
