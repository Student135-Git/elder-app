'use strict';

/* =========================================================
   KindWorld missions (NGO side only).
   An approved NGO's accepted bookings and published volunteer
   work are written to KindWorld's `missions` table
   ({ doc_id, data } in KindWorld's mission format, made in
   account.js). They carry the township only — never an elder's
   address, position or account name, because that table can be
   read by anyone with KindWorld's public key.
   Talks to Supabase's REST API directly, so no library is needed.
   ========================================================= */
const kw = (() => {
  const on = Boolean(KINDWORLD.url && KINDWORLD.anonKey);
  const base = on ? KINDWORLD.url.replace(/\/+$/, '') + '/rest/v1/missions' : '';
  const headers = (extra = {}) => ({
    apikey: KINDWORLD.anonKey,
    Authorization: 'Bearer ' + KINDWORLD.anonKey,
    'Content-Type': 'application/json',
    ...extra,
  });

  async function req(url, opts = {}) {
    const r = await fetch(url, { ...opts, headers: headers(opts.headers) });
    if (!r.ok) throw new Error(`KindWorld ${r.status}`);
    const text = await r.text();
    return text ? JSON.parse(text) : null;
  }

  return {
    on,
    // An NGO mission, already in KindWorld's format (made in account.js).
    saveMission(docId, data) {
      return req(`${base}?on_conflict=doc_id`, {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ doc_id: String(docId), data, updated_at: new Date().toISOString() }),
      });
    },
    remove(id) {
      return req(`${base}?doc_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
    },
  };
})();
