// Comment storage: Supabase when configured in js/config.js, otherwise this browser's localStorage.
(function () {
  const cfg = window.EVU_CONFIG || {};
  const url = (cfg.supabaseUrl || '').replace(/\/+$/, '');
  const key = cfg.supabaseAnonKey || '';
  const shared = Boolean(url && key);
  const TABLE = 'flyer_comments';
  const LS_KEY = 'evu-flyer-comments';

  function headers(extra) {
    // Legacy anon keys are JWTs and also go in Authorization; new sb_publishable_ keys go in apikey only.
    const h = { apikey: key, 'Content-Type': 'application/json' };
    if (key.startsWith('eyJ')) h.Authorization = 'Bearer ' + key;
    return Object.assign(h, extra || {});
  }

  function readLocal() {
    try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; } catch (e) { return []; }
  }
  function writeLocal(rows) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(rows)); return true; } catch (e) { return false; }
  }

  async function counts() {
    if (!shared) {
      const out = {};
      readLocal().forEach((c) => { out[c.flyer_id] = (out[c.flyer_id] || 0) + 1; });
      return out;
    }
    const res = await fetch(`${url}/rest/v1/${TABLE}?select=flyer_id&limit=10000`, { headers: headers() });
    if (!res.ok) throw new Error('Could not load comment counts');
    const out = {};
    (await res.json()).forEach((r) => { out[r.flyer_id] = (out[r.flyer_id] || 0) + 1; });
    return out;
  }

  async function list(flyerId) {
    if (!shared) {
      return readLocal().filter((c) => c.flyer_id === flyerId)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
    }
    const q = `flyer_id=eq.${encodeURIComponent(flyerId)}&order=created_at.asc&select=id,flyer_id,author,body,created_at`;
    const res = await fetch(`${url}/rest/v1/${TABLE}?${q}`, { headers: headers() });
    if (!res.ok) throw new Error('Could not load comments');
    return res.json();
  }

  async function add(flyerId, author, body) {
    const row = { flyer_id: flyerId, author: author.trim().slice(0, 60), body: body.trim().slice(0, 1000) };
    if (!row.author || !row.body) throw new Error('Name and comment are both required');
    if (!shared) {
      const rows = readLocal();
      const saved = Object.assign({ id: Date.now(), created_at: new Date().toISOString() }, row);
      rows.push(saved);
      if (!writeLocal(rows)) throw new Error('This browser blocked saving');
      return saved;
    }
    const res = await fetch(`${url}/rest/v1/${TABLE}`, {
      method: 'POST', headers: headers({ Prefer: 'return=representation' }), body: JSON.stringify(row)
    });
    if (!res.ok) throw new Error('Could not save the comment');
    return (await res.json())[0];
  }

  window.EVU_COMMENTS = { shared, counts, list, add };
})();
