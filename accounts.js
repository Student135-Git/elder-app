'use strict';

/* =========================================================
   Account database (account name + password) on Supabase.
   Set DATABASE in config.js after running database/accounts.sql
   and database/upgrade-2-accounts-ngo.sql.
   - The password is sent over https and scrambled (bcrypt) inside
     the database; it is never stored or readable as text.
   - After sign-in the database gives this phone a random session
     key (token). Later calls send the token, not the password.
     Signing out ends that session in the database too.
   - If upgrade-2 has not been run yet, sign-in still works the old
     way (no token); account settings and NGO publishing say the
     database needs the upgrade.
   With DATABASE empty, accounts stay on this phone as before.
   ========================================================= */
const accounts = (() => {
  const cfg = (typeof DATABASE !== 'undefined' && DATABASE) || {};
  const on = Boolean(cfg.url && cfg.anonKey);
  const base = on ? cfg.url.replace(/\/+$/, '') + '/rest/v1' : '';
  const TOKEN = 'acctToken';

  async function call(path, body) {
    const r = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (r.status === 404) return { ok: false, error: 'upgrade' }; // the function is not in the database yet
    if (!r.ok) throw new Error('database ' + r.status);
    return r.json();
  }
  const rpc = (fn, args) => call('/rpc/' + fn, args);
  const token = () => store.get(TOKEN, null);
  const keep = (res) => { if (res && res.ok && res.token) store.set(TOKEN, res.token); return res; };
  const withToken = (fn, args = {}) => (token() ? rpc(fn, { p_token: token(), ...args }) : Promise.resolve({ ok: false, error: 'signed_out' }));

  return {
    on,
    token,
    // → { ok: true, name, token, role, ngo_status, org, profile } | { ok: false, error: 'taken' | 'invalid' }
    register: async (name, password) => keep(await rpc('elder_register', { p_name: name, p_password: password })),
    // org = { orgName, email, phone, website, about } → the account starts as 'pending'
    registerNgo: async (name, password, org) => keep(await rpc('elder_register_ngo', { p_name: name, p_password: password, p_org: org })),
    // → { ok: true, … } | { ok: false, error: 'wrong' | 'locked', minutes }
    login: async (name, password) => keep(await rpc('elder_login', { p_name: name, p_password: password })),
    session: () => withToken('elder_session'),
    async logout() {
      const t = token();
      store.set(TOKEN, null);
      if (t && on) { try { await rpc('elder_logout', { p_token: t }); } catch { /* signed out on this phone anyway */ } }
    },
    changePassword: (oldPw, newPw) => withToken('elder_change_password', { p_old: oldPw, p_new: newPw }),
    deleteAccount: (password) => withToken('elder_delete_account', { p_password: password }),
    saveProfile: (profile) => withToken('elder_save_profile', { p_profile: profile }),
    ngoPublish: (docId, data) => withToken('ngo_publish', { p_doc_id: String(docId), p_data: data }),
    ngoMine: () => withToken('ngo_my_missions'),
    ngoDelete: (docId) => withToken('ngo_delete_mission', { p_doc_id: String(docId) }),
    ngoSynced: (docId) => withToken('ngo_mark_synced', { p_doc_id: String(docId) }),
    // 居家 bookings → NGO inbox (needs database/upgrade-3-requests.sql)
    requestCreate: (kind, data) => withToken('elder_request_create', { p_kind: kind, p_data: data }),
    myRequests: () => withToken('elder_my_requests'),
    requestCancel: (id) => withToken('elder_request_cancel', { p_id: id }),
    ngoInbox: () => withToken('ngo_inbox'),
    ngoDecide: (id, approve, docId, mission, note) => withToken('ngo_request_decide', { p_id: id, p_approve: approve, p_doc_id: docId == null ? null : String(docId), p_mission: mission || null, p_note: note || null }),
    // Names and dates only (no passwords) — for checking who has signed up.
    list: () => call('/elder_accounts_list?select=name,created_at,last_login'),
  };
})();
