// Conexión con Supabase: lectura pública de productos y panel con usuario y contraseña
(() => {
  const URL_ = 'https://zsycldutvzyophayidnq.supabase.co', KEY = 'sb_publishable_4Dn30N56tkNbDue_1PipSw_eXi-kY_2';
  const T = { products: new Map(), config: new Map(), works: new Map() }, listo = {}, subs = [];
  let sb = null;
  const $ = i => document.getElementById(i);
  const err = (code, message) => Object.assign(new Error(message || code), { code });
  const meta = { fromCache: false, hasPendingWrites: false };
  const snap = (t, id) => ({ id, exists: T[t].has(id), data: () => T[t].get(id), metadata: meta });
  const avisar = t => subs.filter(s => s.t === t).forEach(s => s.f());

  async function leer(t) {
    const m = new Map();
    for (let i = 0; ; i += 1000) {
      const r = await fetch(`${URL_}/rest/v1/${t}?select=id,data&order=id&limit=1000&offset=${i}`, { headers: { apikey: KEY } });
      if (!r.ok) throw err('unavailable');
      const l = await r.json();
      l.forEach(x => m.set(x.id, x.data));
      if (l.length < 1000) break;
    }
    T[t] = m; listo[t] = 1; avisar(t);
  }
  async function cargar(t, n = 0) {
    try { await leer(t); } catch { if (n < 5) setTimeout(() => cargar(t, n + 1), 1500 * 2 ** n); }
  }
  const pasar = e => {
    if (!e) return;
    if (e.code === '42501' || e.status === 401 || e.status === 403) throw err('revoked', e.message);
    if (/fetch|network|timeout/i.test(e.message || '') || e.status >= 500 || e.status === 429) throw err('unavailable', e.message);
    throw err('invalid_argument', e.message);
  };
  const doc = p => {
    const [t, id] = p.split('/');
    return {
      async set(data) {
        const { data: r, error, status } = await sb.from(t).upsert({ id, data, updated_at: new Date().toISOString() }).select('id');
        pasar(error && { ...error, message: error.message, status });
        if (!r?.length) throw err('revoked');
        T[t].set(id, data); avisar(t);
      },
      async delete() {
        const { data: r, error, status } = await sb.from(t).delete().eq('id', id).select('id');
        pasar(error && { ...error, message: error.message, status });
        if (!r?.length && T[t].has(id)) throw err('revoked');
        T[t].delete(id); avisar(t);
      },
      onSnapshot(f) { const g = () => f(snap(t, id)); subs.push({ t, f: g }); if (listo[t]) g(); }
    };
  };
  const collection = t => {
    const o = { limit: () => o, onSnapshot(f) {
      const g = () => { const docs = [...T[t].keys()].map(id => snap(t, id)); f({ docs, size: docs.length, empty: !docs.length, metadata: meta }); };
      subs.push({ t, f: g }); if (listo[t]) g();
    } };
    return o;
  };

  // Fotos: el nombre es un identificador al azar
  const assets = { async upload(b) {
    const id = crypto.randomUUID();
    const { error } = await sb.storage.from('fotos').upload(id, b, { contentType: b.type, cacheControl: '31536000' });
    if (error) throw err('unavailable', error.message);
    return { id };
  } };

  let abrir;
  const dentro = new Promise(f => { abrir = f; });
  const lib = () => window.supabase ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'js/supabase-2.120.0.js'; s.onload = ok; s.onerror = no; document.head.append(s);
  });
  async function entrar() {
    const { data, error } = await sb.rpc('soy_admin');
    if (error) throw error;
    if (data !== true) { await sb.auth.signOut(); return false; }
    $('ing').hidden = true; $('sal').hidden = false; abrir(assets); return true;
  }
  let abierto = 0;
  async function panel() {
    if (abierto) return; abierto = 1;
    $('pno').textContent = 'Entrá con tu usuario para cargar productos y precios.';
    $('pno').insertAdjacentHTML('afterend', `<form id="ing" class="box gr" style="max-width:460px;grid-template-columns:minmax(0,1fr);margin-top:24px"><label>Correo<input id="i-m" type="email" autocomplete="username" required></label><label>Contraseña<input id="i-c" type="password" autocomplete="current-password" required></label><p class="note" id="i-e" role="alert"></p><button class="btn hot" id="i-b">Entrar</button></form><button class="btn alt" id="sal" type="button" hidden style="margin-top:18px">Salir</button>`);
    $('sal').onclick = async () => { await sb.auth.signOut(); location.reload(); };
    $('ing').onsubmit = async e => {
      e.preventDefault(); $('i-b').disabled = true; $('i-e').textContent = 'Entrando…';
      try {
        await lib(); sb ||= window.supabase.createClient(URL_, KEY);
        const { error } = await sb.auth.signInWithPassword({ email: $('i-m').value.trim(), password: $('i-c').value });
        if (error) $('i-e').textContent = error.code === 'invalid_credentials' ? 'El correo o la contraseña no coinciden.' : error.code === 'email_not_confirmed' ? 'Falta confirmar ese correo.' : 'No se pudo entrar. Probá de nuevo en un momento.';
        else { $('i-c').value = ''; $('i-e').textContent = await entrar() ? '' : 'Esa cuenta no tiene permiso para el panel.'; }
      } catch { $('i-e').textContent = 'No se pudo entrar. Revisá la conexión.'; }
      $('i-b').disabled = false;
    };
    try {
      await lib(); sb ||= window.supabase.createClient(URL_, KEY);
      const { data } = await sb.auth.getSession();
      if (data.session) await entrar();
    } catch { /* queda el formulario */ }
  }
  const ver = () => { if (location.hash === '#panel') panel(); };
  addEventListener('hashchange', ver); addEventListener('DOMContentLoaded', () => {
    ver();
    try { if (Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k))) panel(); } catch { /* sin almacenamiento */ }
  });
  cargar('products'); cargar('config'); cargar('works');
  window.claude = { use: async n => n === 'db' ? { doc, collection } : n === 'assets' ? dentro : null };
})();
