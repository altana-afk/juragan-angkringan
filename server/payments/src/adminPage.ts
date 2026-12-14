/**
 * Halaman admin (HTML satu file) yang disajikan Worker di /admin.
 * Semua data diambil dari /v1/admin/* dengan token admin; halaman ini sendiri tidak berisi rahasia.
 */
export const ADMIN_PAGE = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Admin · Juragan Angkringan</title>
<style>
  :root { --bg:#14110e; --panel:#1f1a15; --line:#3a3128; --text:#f3ead9; --muted:#a8998a; --accent:#f2a93b; --good:#6cc28a; --bad:#e46a5e; --radius:10px; }
  * { box-sizing: border-box; }
  body { margin:0; font:15px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; background:var(--bg); color:var(--text); }
  header { position:sticky; top:0; z-index:5; display:flex; align-items:center; gap:12px; padding:10px 16px; background:var(--panel); border-bottom:1px solid var(--line); }
  header h1 { font-size:16px; margin:0; flex:1; }
  .mode { font-size:12px; padding:2px 8px; border-radius:999px; border:1px solid var(--line); color:var(--muted); }
  nav { display:flex; gap:4px; padding:8px 12px; overflow-x:auto; border-bottom:1px solid var(--line); background:var(--panel); }
  nav button { flex:none; }
  main { max-width:1100px; margin:0 auto; padding:16px; display:flex; flex-direction:column; gap:14px; }
  section.card { background:var(--panel); border:1px solid var(--line); border-radius:var(--radius); padding:14px; }
  section.card > h2 { font-size:15px; margin:0 0 10px; }
  .grid { display:grid; gap:12px; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); }
  .stats { display:grid; gap:10px; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); }
  .stat { padding:10px; border:1px solid var(--line); border-radius:8px; }
  .stat b { display:block; font-size:20px; color:var(--accent); }
  .stat span { color:var(--muted); font-size:12px; }
  label { display:flex; flex-direction:column; gap:4px; font-size:12px; color:var(--muted); }
  input, select, textarea { font:inherit; color:var(--text); background:#120f0c; border:1px solid var(--line); border-radius:8px; padding:8px 10px; min-height:40px; width:100%; }
  textarea { font-family:ui-monospace, Consolas, monospace; font-size:13px; min-height:110px; }
  button { font:inherit; min-height:40px; padding:6px 14px; border-radius:8px; border:1px solid var(--line); background:#2b241d; color:var(--text); cursor:pointer; }
  button:hover { border-color:var(--accent); }
  button.primary { background:var(--accent); border-color:var(--accent); color:#1b140c; font-weight:600; }
  button.danger { border-color:var(--bad); color:var(--bad); }
  button.tab.active { border-color:var(--accent); color:var(--accent); }
  button:disabled { opacity:.5; cursor:default; }
  .row { display:flex; gap:8px; flex-wrap:wrap; align-items:flex-end; }
  .row > label { flex:1 1 140px; }
  .muted { color:var(--muted); font-size:12px; }
  .table-wrap { overflow-x:auto; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { text-align:left; padding:6px 8px; border-bottom:1px solid var(--line); vertical-align:top; }
  th { color:var(--muted); font-weight:500; white-space:nowrap; }
  td.mono, .mono { font-family:ui-monospace, Consolas, monospace; font-size:12px; word-break:break-all; }
  a.link, button.link { background:none; border:0; padding:0; min-height:0; color:var(--accent); cursor:pointer; text-decoration:underline; }
  .pill { display:inline-block; padding:1px 8px; border-radius:999px; font-size:12px; border:1px solid var(--line); }
  .pill.good { color:var(--good); border-color:var(--good); }
  .pill.bad { color:var(--bad); border-color:var(--bad); }
  #toast { position:fixed; left:50%; bottom:20px; transform:translateX(-50%); max-width:min(92vw, 520px); padding:10px 16px; border-radius:8px; background:#2b241d; border:1px solid var(--line); opacity:0; pointer-events:none; transition:opacity .2s; z-index:10; }
  #toast.show { opacity:1; }
  #toast.err { border-color:var(--bad); }
  #login { max-width:420px; margin:12vh auto; }
  .hidden { display:none !important; }
  .danger-zone { border-color:var(--bad); }
  .boost-btns { display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; margin-top:6px; }
  @media (max-width:640px) { main { padding:10px; } section.card { padding:12px; } th, td { padding:5px 6px; } }
</style>
</head>
<body>
<div id="toast" role="status" aria-live="polite"></div>

<section id="login" class="card">
  <h2>Masuk admin</h2>
  <p class="muted">Masukkan token admin (ADMIN_TOKEN yang kamu simpan dengan wrangler secret).</p>
  <form id="loginForm" class="row">
    <label>Token admin<input id="token" type="password" autocomplete="current-password" required></label>
    <label style="flex:0 0 auto;flex-direction:row;align-items:center;gap:6px"><input id="remember" type="checkbox" style="width:auto;min-height:0"> Ingat di browser ini</label>
    <button class="primary" type="submit">Masuk</button>
  </form>
</section>

<div id="app" class="hidden">
  <header>
    <h1>Admin Juragan Angkringan</h1>
    <span id="mode" class="mode"></span>
    <button id="logout" type="button">Keluar</button>
  </header>
  <nav aria-label="Menu admin">
    <button class="tab active" data-tab="overview" type="button">Ringkasan</button>
    <button class="tab" data-tab="player" type="button">Pemain</button>
    <button class="tab" data-tab="seasons" type="button">Hadiah season</button>
    <button class="tab" data-tab="sql" type="button">Konsol SQL</button>
    <button class="tab" data-tab="logs" type="button">Log admin</button>
  </nav>
  <main>
    <div id="tab-overview"></div>
    <div id="tab-player" class="hidden">
      <section class="card">
        <h2>Cari pemain</h2>
        <form id="searchForm" class="row">
          <label>UID Firebase atau ID pesanan (minimal 3 huruf awal)<input id="q" required></label>
          <button class="primary" type="submit">Cari</button>
        </form>
        <div id="searchResults"></div>
      </section>
      <div id="player"></div>
    </div>
    <div id="tab-sql" class="hidden">
      <section class="card">
        <h2>Konsol SQL</h2>
        <p class="muted">Akses penuh ke database D1. Perintah selain SELECT/PRAGMA/WITH/EXPLAIN mengubah data dan tidak bisa dibatalkan; buat cadangan dulu (<span class="mono">wrangler d1 export</span>). Semua perintah tercatat di log admin.</p>
        <form id="sqlForm" style="display:flex;flex-direction:column;gap:8px">
          <textarea id="sql" spellcheck="false" placeholder="SELECT uid, json_extract(state,'$.wallet.diamonds') AS diamond FROM premium_accounts LIMIT 20"></textarea>
          <div class="row">
            <label style="flex:0 0 auto;flex-direction:row;align-items:center;gap:6px"><input id="sqlWrite" type="checkbox" style="width:auto;min-height:0"> Izinkan mengubah data</label>
            <button class="primary" type="submit">Jalankan</button>
          </div>
        </form>
        <div id="sqlOut"></div>
      </section>
    </div>
    <div id="tab-logs" class="hidden"></div>
    <div id="tab-seasons" class="hidden"></div>
  </main>
</div>

<script>
(() => {
  const $ = (s) => document.querySelector(s);
  let token = sessionStorage.getItem('ja-admin') || localStorage.getItem('ja-admin') || '';
  let catalog = { items: [], boosters: [], products: [] };
  let current = null;

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmtTime = (ms) => (ms ? new Date(Number(ms)).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }) + ' WIB' : '–');
  const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
  const toast = (msg, err) => { const t = $('#toast'); t.textContent = msg; t.className = 'show' + (err ? ' err' : ''); clearTimeout(t._h); t._h = setTimeout(() => (t.className = ''), 3500); };

  async function api(path, body) {
    const res = await fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 || res.status === 404 && data.error === 'admin_disabled') { logout(); throw new Error(data.message || 'Token salah atau admin belum aktif.'); }
    if (!res.ok) throw new Error(data.message || data.error || ('HTTP ' + res.status));
    return data;
  }
  async function act(fn, okMsg) {
    try { const r = await fn(); if (okMsg) toast(okMsg); return r; } catch (e) { toast(e.message, true); return null; }
  }

  function table(rows, cols) {
    if (!rows || !rows.length) return '<p class="muted">Kosong.</p>';
    const keys = cols || Object.keys(rows[0]);
    return '<div class="table-wrap"><table><thead><tr>' + keys.map((k) => '<th>' + esc(k) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr>' + keys.map((k) => '<td class="mono">' + esc(typeof r[k] === 'object' && r[k] !== null ? JSON.stringify(r[k]) : r[k]) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div>';
  }

  // ---------------- masuk / keluar
  function logout() { token = ''; sessionStorage.removeItem('ja-admin'); localStorage.removeItem('ja-admin'); $('#app').classList.add('hidden'); $('#login').classList.remove('hidden'); }
  $('#logout').onclick = logout;
  $('#loginForm').onsubmit = async (e) => {
    e.preventDefault();
    token = $('#token').value.trim();
    const ok = await act(() => loadOverview());
    if (ok === null) return;
    ($('#remember').checked ? localStorage : sessionStorage).setItem('ja-admin', token);
    $('#token').value = '';
  };

  // ---------------- tab
  document.querySelectorAll('nav .tab').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  function showTab(id) {
    document.querySelectorAll('nav .tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === id));
    ['overview', 'player', 'seasons', 'sql', 'logs'].forEach((t) => $('#tab-' + t).classList.toggle('hidden', t !== id));
    if (id === 'overview') act(loadOverview);
    if (id === 'logs') act(loadLogs);
    if (id === 'seasons') act(loadSeasons);
  }

  // ---------------- ringkasan
  async function loadOverview() {
    const d = await api('/v1/admin/overview');
    catalog = d.catalog;
    $('#login').classList.add('hidden');
    $('#app').classList.remove('hidden');
    $('#mode').textContent = d.mode || '';
    const s = d.stats;
    $('#tab-overview').innerHTML =
      '<section class="card"><h2>Ringkasan</h2><div class="stats">' +
      [['Akun dengan dompet', s.accounts], ['Pesanan lunas', s.paidOrders], ['Pendapatan', rupiah(s.revenue)], ['Pesanan menunggu', s.pendingOrders]]
        .map(([k, v]) => '<div class="stat"><b>' + esc(v) + '</b><span>' + esc(k) + '</span></div>').join('') +
      '</div><p class="muted" style="margin-top:10px">' + (d.season ? 'Monthly Pass Season ' + d.season.id + ': ' + fmtTime(d.season.startsAt) + ' → ' + fmtTime(d.season.endsAt) : 'Season Monthly Pass belum dimulai.') + '</p></section>' +
      '<div class="grid">' +
      '<section class="card"><h2>Akun terbaru</h2>' + (d.recentAccounts.length ? '<div class="table-wrap"><table><thead><tr><th>UID</th><th>Diamond</th><th>Diubah</th></tr></thead><tbody>' +
        d.recentAccounts.map((a) => '<tr><td class="mono"><button class="link" data-uid="' + esc(a.uid) + '">' + esc(a.uid) + '</button></td><td>' + esc(a.diamonds) + '</td><td>' + fmtTime(a.updated_at) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Belum ada.</p>') + '</section>' +
      '<section class="card"><h2>Kepemilikan produk</h2>' + table(d.entitlements, ['product_id', 'n']) + '</section>' +
      '</div>' +
      '<section class="card"><h2>Tindakan admin terakhir</h2>' + logTable(d.logs) + '</section>';
    bindUidLinks($('#tab-overview'));
    return d;
  }
  function bindUidLinks(root) { root.querySelectorAll('[data-uid]').forEach((b) => (b.onclick = () => { showTab('player'); openPlayer(b.dataset.uid); })); }
  function logTable(rows) {
    if (!rows || !rows.length) return '<p class="muted">Belum ada.</p>';
    return '<div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Tindakan</th><th>UID</th><th>Detail</th></tr></thead><tbody>' +
      rows.map((r) => '<tr><td>' + fmtTime(r.at) + '</td><td>' + esc(r.action) + '</td><td class="mono">' + (r.uid ? '<button class="link" data-uid="' + esc(r.uid) + '">' + esc(r.uid) + '</button>' : '–') + '</td><td class="mono">' + esc(r.detail) + '</td></tr>').join('') + '</tbody></table></div>';
  }
  async function loadLogs() { const d = await api('/v1/admin/logs'); $('#tab-logs').innerHTML = '<section class="card"><h2>Log admin (100 terakhir)</h2>' + logTable(d.logs) + '</section>'; bindUidLinks($('#tab-logs')); }

  // ---------------- hadiah season
  async function loadSeasons() {
    const d = await api('/v1/admin/seasons');
    const pill = (s) => s.status === 'berjalan' ? '<span class="pill good">berjalan</span>' : s.status === 'selesai' ? '<span class="pill">selesai</span>' : '<span class="pill">akan datang</span>';
    $('#tab-seasons').innerHTML =
      '<section class="card"><h2>Hadiah season</h2><p class="muted">Hadiah diatur di <span class="mono">src/config/monthlySeasons.ts</span> (tema baru di <span class="mono">src/config/seasonThemes.ts</span>), lalu dirilis seperti biasa. Season tanpa rencana memakai hadiah dasar. Panduan: <span class="mono">docs/premium/HADIAH-SEASON.md</span>.</p></section>' +
      d.seasons.map((s) =>
        '<section class="card"><h2>Season ' + esc(s.id) + (s.title ? ' · ' + esc(s.title) : '') + ' ' + pill(s) + '</h2>' +
        '<p class="muted">' + fmtTime(s.startsAt) + ' → ' + fmtTime(s.endsAt) + ' · klaim sampai ' + fmtTime(s.claimUntil) + '</p>' +
        (s.planned ? '' : '<p><span class="pill bad">belum diatur</span> <span class="muted">memakai hadiah dasar (tanpa tema baru)</span></p>') +
        (s.special.length ? '<p class="muted" style="margin-bottom:4px">Hadiah khusus season ini:</p>' + table(s.special.map((x) => ({ jalur: x.track, level: x.level, hadiah: x.reward }))) : '') +
        '<details style="margin-top:8px"><summary class="muted">Lihat 60 level</summary>' +
        table(s.free.map((f, i) => ({ level: i + 1, free: f, paid: s.paid[i] }))) + '</details></section>'
      ).join('');
  }

  // ---------------- cari & detail pemain
  $('#searchForm').onsubmit = async (e) => {
    e.preventDefault();
    const q = $('#q').value.trim();
    const d = await act(() => api('/v1/admin/search?q=' + encodeURIComponent(q)));
    if (!d) return;
    const exact = d.results.find((r) => r.uid === q);
    if (exact || d.results.length === 0) { $('#searchResults').innerHTML = d.results.length ? '' : '<p class="muted">Tidak ditemukan di database. Kamu tetap bisa membuka UID ini untuk memberi diamond/produk.</p>'; openPlayer(q); return; }
    $('#searchResults').innerHTML = '<ul>' + d.results.map((r) => '<li><button class="link mono" data-uid="' + esc(r.uid) + '">' + esc(r.uid) + '</button> <span class="muted">' + esc(r.where) + '</span></li>').join('') + '</ul>';
    bindUidLinks($('#searchResults'));
  };

  async function openPlayer(uid) {
    const d = await act(() => api('/v1/admin/account?uid=' + encodeURIComponent(uid)));
    if (!d) return;
    current = d;
    renderPlayer(d);
  }
  const reload = () => openPlayer(current.uid);

  function renderPlayer(d) {
    const w = d.wallet;
    const now = Date.now();
    const box = $('#player');
    box.innerHTML =
      '<section class="card"><h2>Pemain <span class="mono">' + esc(d.uid) + '</span></h2>' +
      '<p class="muted">' + (d.exists ? 'Dompet versi ' + esc(d.version) + ' · diubah ' + fmtTime(d.updatedAt) : 'Belum punya dompet di server (akan dibuat saat kamu memberi diamond/item/booster).') + (d.corrupt ? ' · <span class="pill bad">data dompet rusak</span>' : '') + '</p>' +
      '<div class="stats"><div class="stat"><b>' + esc(w ? w.diamonds : 0) + '</b><span>Diamond</span></div>' +
      '<div class="stat"><b>' + esc(d.entitlements.length) + '</b><span>Produk dimiliki</span></div>' +
      '<div class="stat"><b>' + esc(d.orders.filter((o) => o.status === 'paid').length) + '</b><span>Pesanan lunas</span></div></div></section>' +

      '<div class="grid">' +
      '<section class="card"><h2>Diamond</h2><form id="fDia" class="row">' +
      '<label>Tambah (+) atau kurangi (−)<input name="amount" type="number" step="1" placeholder="100 atau -50" required></label>' +
      '<label>Alasan (tercatat)<input name="reason" maxlength="200" placeholder="kompensasi bug"></label>' +
      '<button class="primary" type="submit">Simpan</button></form>' +
      '<p class="muted">Pengurangan berhenti di 0. Masuk ke riwayat diamond pemain dengan sumber "admin".</p></section>' +

      '<section class="card"><h2>Booster Pass sementara</h2>' +
      catalog.boosters.map((k) => {
        const until = w && w.boosters ? Number(w.boosters[k] || 0) : 0;
        return '<div style="margin-bottom:12px"><b>' + esc(k) + '</b> <span class="muted">' + (until > now ? 'aktif sampai ' + fmtTime(until) : 'tidak aktif') + '</span><div class="boost-btns">' +
          [1, 3, 7].map((n) => '<button type="button" data-boost="' + esc(k) + '" data-days="' + n + '">+' + n + ' hari</button>').join('') +
          '<button type="button" class="danger" data-boost="' + esc(k) + '" data-days="0">Hentikan</button></div></div>';
      }).join('') + '</section>' +
      '</div>' +

      '<section class="card"><h2>Item</h2><div class="table-wrap"><table><thead><tr><th>Item</th><th>Jumlah</th><th></th></tr></thead><tbody>' +
      catalog.items.map((it) => '<tr><td class="mono">' + esc(it) + '</td><td><input type="number" min="0" step="1" value="' + esc(w && w.items ? w.items[it] || 0 : 0) + '" data-item-qty="' + esc(it) + '" style="max-width:120px"></td><td><button type="button" data-item="' + esc(it) + '">Simpan</button></td></tr>').join('') +
      '</tbody></table></div></section>' +

      '<section class="card"><h2>Kepemilikan (Pass, tema, booster permanen, Monthly Pass)</h2>' +
      (d.entitlements.length ? '<div class="table-wrap"><table><thead><tr><th>Produk</th><th>Asal</th><th>Sejak</th><th></th></tr></thead><tbody>' +
        d.entitlements.map((e) => '<tr><td class="mono">' + esc(e.product_id) + '</td><td class="mono">' + esc(String(e.order_id).startsWith('ADMIN-') ? 'admin' : e.order_id) + '</td><td>' + fmtTime(e.granted_at) + '</td><td><button type="button" class="danger" data-revoke="' + esc(e.product_id) + '">Cabut</button></td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Belum punya produk.</p>') +
      '<form id="fEnt" class="row" style="margin-top:10px"><label>Beri produk<select name="productId">' +
      catalog.products.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + ' (' + esc(p.id) + ')</option>').join('') +
      '<option value="__mp">Monthly Pass (pilih season →)</option></select></label>' +
      '<label style="flex:0 1 120px">Season<input name="season" type="number" min="1" value="1"></label>' +
      '<button class="primary" type="submit">Beri</button></form>' +
      '<p class="muted">Produk yang benar-benar dibayar pemain sebaiknya tidak dicabut kecuali refund.</p></section>' +

      '<section class="card"><h2>Monthly Pass</h2>' + table(d.monthly.progress, ['season', 'points', 'updated_at']) +
      '<form id="fMp" class="row" style="margin-top:10px"><label style="flex:0 1 120px">Season<input name="season" type="number" min="1" value="1" required></label><label>Set poin menjadi<input name="points" type="number" min="0" required></label><button class="primary" type="submit">Simpan poin</button><button type="button" class="danger" id="mpReset">Reset klaim season ini</button></form>' +
      '<details style="margin-top:8px"><summary class="muted">Hadiah yang sudah diklaim (' + d.monthly.claims.length + ')</summary>' + table(d.monthly.claims) + '</details></section>' +

      '<section class="card"><h2>Riwayat diamond (30 terakhir)</h2>' + (w ? table(w.ledger.map((t) => ({ waktu: fmtTime(t.at), sumber: t.source, jenis: t.kind, jumlah: t.amount, saldo: t.after, ref: t.ref || '' }))) : '<p class="muted">Kosong.</p>') + '</section>' +
      '<section class="card"><h2>Pesanan</h2>' + table(d.orders.map((o) => ({ ...o, amount: rupiah(o.amount), created_at: fmtTime(o.created_at), paid_at: fmtTime(o.paid_at) }))) + '</section>' +
      '<section class="card"><h2>Operasi dompet terakhir</h2>' + table(d.ops.map((o) => ({ ...o, at: fmtTime(o.at) }))) + '</section>' +
      '<section class="card"><h2>Log admin untuk pemain ini</h2>' + logTable(d.logs) + '</section>' +

      '<section class="card danger-zone"><h2>Zona bahaya</h2><form id="fDel" class="row"><label>Ketik HAPUS untuk menghapus dompet, item, kepemilikan & Monthly Pass akun ini (catatan pembayaran tetap)<input name="confirm" autocomplete="off"></label><button class="danger" type="submit">Hapus data akun</button></form></section>';

    const uid = d.uid;
    $('#fDia').onsubmit = async (e) => { e.preventDefault(); const f = e.target; if (await act(() => api('/v1/admin/diamonds', { uid, amount: Number(f.amount.value), reason: f.reason.value }), 'Diamond diperbarui.')) reload(); };
    box.querySelectorAll('[data-boost]').forEach((b) => (b.onclick = async () => { if (await act(() => api('/v1/admin/booster', { uid, kind: b.dataset.boost, days: Number(b.dataset.days) }), 'Booster diperbarui.')) reload(); }));
    box.querySelectorAll('[data-item]').forEach((b) => (b.onclick = async () => { const qty = Number(box.querySelector('[data-item-qty="' + b.dataset.item + '"]').value); if (await act(() => api('/v1/admin/item', { uid, item: b.dataset.item, qty }), 'Item disimpan.')) reload(); }));
    box.querySelectorAll('[data-revoke]').forEach((b) => (b.onclick = async () => { if (!confirm('Cabut ' + b.dataset.revoke + ' dari pemain ini?')) return; if (await act(() => api('/v1/admin/entitlement', { uid, productId: b.dataset.revoke, action: 'revoke' }), 'Produk dicabut.')) reload(); }));
    $('#fEnt').onsubmit = async (e) => { e.preventDefault(); const f = e.target; const productId = f.productId.value === '__mp' ? 'monthly_pass:' + f.season.value : f.productId.value; if (await act(() => api('/v1/admin/entitlement', { uid, productId, action: 'grant' }), 'Produk diberikan.')) reload(); };
    $('#fMp').onsubmit = async (e) => { e.preventDefault(); const f = e.target; if (await act(() => api('/v1/admin/monthly/points', { uid, season: Number(f.season.value), points: Number(f.points.value) }), 'Poin disimpan.')) reload(); };
    $('#mpReset').onclick = async () => { const season = Number($('#fMp').season.value); if (!confirm('Hapus semua catatan klaim Season ' + season + '? Hadiah bisa diklaim lagi.')) return; if (await act(() => api('/v1/admin/monthly/reset-claims', { uid, season }), 'Klaim direset.')) reload(); };
    $('#fDel').onsubmit = async (e) => { e.preventDefault(); const c = e.target.confirm.value; if (c !== 'HAPUS') return toast('Ketik HAPUS dulu.', true); if (!confirm('Yakin? Ini tidak bisa dibatalkan.')) return; if (await act(() => api('/v1/admin/account/delete', { uid, confirm: c }), 'Data akun dihapus.')) reload(); };
  }

  // ---------------- SQL
  $('#sqlForm').onsubmit = async (e) => {
    e.preventDefault();
    const sql = $('#sql').value;
    const write = $('#sqlWrite').checked;
    if (write && !confirm('Jalankan perintah yang mengubah data?')) return;
    const d = await act(() => api('/v1/admin/sql', { sql, write }));
    if (!d) return;
    $('#sqlOut').innerHTML = d.rows ? '<p class="muted">' + d.rows.length + ' baris' + (d.truncated ? ' (dipotong 1000)' : '') + '</p>' + table(d.rows) : '<p>' + esc(d.changes) + ' baris berubah.</p>';
    $('#sqlWrite').checked = false;
  };

  if (token) act(loadOverview).then((r) => { if (r === null) logout(); });
})();
</script>
</body>
</html>`;
