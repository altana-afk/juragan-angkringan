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
  .offer-row { padding:8px; border:1px solid var(--line); border-radius:8px; }
  .offer-row > button { flex:0 0 auto; }
  .offer-preview { max-width:380px; padding:12px; border:1px solid var(--accent); border-radius:var(--radius); background:#120f0c; }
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
    <button class="tab" data-tab="offers" type="button">Penawaran</button>
    <button class="tab" data-tab="mail" type="button">Kotak Surat</button>
    <button class="tab" data-tab="redeem" type="button">Kode Redeem</button>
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
    <div id="tab-offers" class="hidden"></div>
    <div id="tab-mail" class="hidden"></div>
    <div id="tab-redeem" class="hidden"></div>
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
    if (!res.ok) { const err = new Error(data.message || data.error || ('HTTP ' + res.status)); err.details = data.details; throw err; }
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
    ['overview', 'player', 'offers', 'mail', 'redeem', 'seasons', 'sql', 'logs'].forEach((t) => $('#tab-' + t).classList.toggle('hidden', t !== id));
    if (id === 'offers') act(loadOffers);
    if (id === 'mail') act(loadMail);
    if (id === 'redeem') act(loadRedeem);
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

  // ---------------- penawaran (Toko Dinamis, 0.28.0)
  let offerCat = { items: [], boosters: [], themes: [], arts: [], limits: {} };
  let offerList = [];
  let offerRows = [];
  const WIB = 7 * 3600000;
  const BOOST = { income: 'Booster Income Pass', customers: 'Booster Customers Pass', storage: 'Booster Storage Pass' };
  const KINDS = [['diamonds', 'Diamond'], ['cash', 'Uang kas'], ['booster', 'Booster Pass'], ['item', 'Item'], ['theme', 'Tema']];
  const toWibInput = (ms) => (ms === null || ms === undefined ? '' : new Date(Number(ms) + WIB).toISOString().slice(0, 16));
  const fromWibInput = (v) => { if (!v) return null; const p = v.split(/[-T:]/).map(Number); return Date.UTC(p[0], p[1] - 1, p[2], p[3] - 7, p[4]); };
  const themeName = (id) => { const t = offerCat.themes.find((x) => x.id === id); return t ? t.name : id; };
  function contentText(c) {
    if (c.kind === 'diamonds') return c.amount + ' diamond';
    if (c.kind === 'cash') return 'Uang kas ' + rupiah(c.amount);
    if (c.kind === 'booster') return (BOOST[c.booster] || c.booster) + ' ' + c.days + ' hari';
    if (c.kind === 'item') return c.item + (Number(c.qty) > 1 ? ' ×' + c.qty : '');
    if (c.kind === 'theme') return 'Tema ' + themeName(c.themeId);
    return '?';
  }
  const priceText = (kind, price) => (kind === 'idr' ? rupiah(price) : Number(price || 0).toLocaleString('id-ID') + ' 💎');
  function offerStatus(o, now) {
    if (o.broken) return '<span class="pill bad">rusak</span>';
    if (!o.active) return '<span class="pill">nonaktif</span>';
    if (o.def.startsAt !== null && o.def.startsAt > now) return '<span class="pill">terjadwal</span>';
    if (o.def.endsAt !== null && o.def.endsAt <= now) return '<span class="pill">berakhir</span>';
    return '<span class="pill good">tayang</span>';
  }
  const airtime = (d) => (d.startsAt === null ? 'langsung' : fmtTime(d.startsAt)) + ' → ' + (d.endsAt === null ? 'tanpa akhir' : fmtTime(d.endsAt));

  async function loadOffers() {
    const d = await api('/v1/admin/offers');
    offerCat = d.catalog;
    offerList = d.offers;
    const now = d.now;
    const rows = offerList.map((o) => {
      const def = o.def;
      const name = def ? def.name.id : o.id;
      return '<tr><td><b>' + esc(name) + '</b><div class="mono muted">' + esc(o.id) + ' · v' + esc(o.version) + '</div></td>' +
        '<td>' + offerStatus(o, now) + '</td>' +
        '<td>' + (def ? esc(priceText(def.priceKind, def.price)) + (def.priceKind === 'idr' ? ' <span class="muted">QRIS</span>' : '') : '–') + '</td>' +
        '<td>' + (def ? (def.limitPerAccount === null ? 'tanpa batas' : esc(def.limitPerAccount) + '× / akun') : '–') + '</td>' +
        '<td class="muted">' + (def ? esc(airtime(def)) : '–') + '</td>' +
        '<td>' + esc(o.sold) + ' <span class="muted">(' + esc(o.buyers) + ' akun)</span></td>' +
        '<td>' + (def ? esc(priceText(def.priceKind, o.revenue)) : esc(o.revenue)) + '</td>' +
        '<td><div class="row" style="gap:6px">' +
        (def ? '<button type="button" data-oedit="' + esc(o.id) + '">Ubah</button>' : '') +
        (o.active ? '<button type="button" class="danger" data-oact="' + esc(o.id) + '" data-on="0">Matikan</button>' : (def ? '<button type="button" class="primary" data-oact="' + esc(o.id) + '" data-on="1">Nyalakan</button>' : '')) +
        '<button type="button" data-obuy="' + esc(o.id) + '">Pembeli</button>' +
        (o.sold === 0 ? '<button type="button" class="danger" data-odel="' + esc(o.id) + '">Hapus</button>' : '') +
        '</div></td></tr>';
    }).join('');
    $('#tab-offers').innerHTML =
      '<section class="card"><h2>Penawaran toko</h2>' +
      '<p class="muted">Penawaran tampil di Toko Premium game tanpa deploy. Harga, isi, batas, dan masa tayang dibaca server setiap kali pemain membeli; pesanan yang sudah dibuat tetap memakai isi saat dibuat. Penawaran Rupiah dibayar QRIS dan tampil "Segera hadir" selama pembayaran QRIS ditutup; penawaran diamond bisa dibeli kapan saja oleh pemain yang login. Uang kas masuk ke permainan yang sedang dimainkan pemain di perangkatnya. Penawaran yang sudah pernah dipesan tidak bisa dihapus, nonaktifkan saja. Panduan: <span class="mono">docs/premium/TOKO-DINAMIS.md</span>.</p>' +
      '<div class="row"><button class="primary" type="button" id="offerNew">+ Penawaran baru</button></div></section>' +
      '<section class="card"><h2>Daftar penawaran</h2>' + (offerList.length ? '<div class="table-wrap"><table><thead><tr><th>Penawaran</th><th>Status</th><th>Harga</th><th>Batas</th><th>Masa tayang (WIB)</th><th>Terjual</th><th>Pendapatan</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">Belum ada penawaran.</p>') + '</section>' +
      '<div id="offerEditor"></div><div id="offerBuyers"></div>';
    const box = $('#tab-offers');
    $('#offerNew').onclick = () => openOfferEditor(null);
    box.querySelectorAll('[data-oedit]').forEach((b) => (b.onclick = () => openOfferEditor(offerList.find((o) => o.id === b.dataset.oedit).def)));
    box.querySelectorAll('[data-oact]').forEach((b) => (b.onclick = async () => {
      const on = b.dataset.on === '1';
      if (!confirm((on ? 'Nyalakan' : 'Matikan') + ' penawaran ' + b.dataset.oact + '?' + (on ? ' Penawaran langsung tampil di toko semua pemain (bila dalam masa tayang).' : ''))) return;
      if (await act(() => api('/v1/admin/offers/' + encodeURIComponent(b.dataset.oact) + '/active', { active: on }), on ? 'Penawaran dinyalakan.' : 'Penawaran dimatikan.')) act(loadOffers);
    }));
    box.querySelectorAll('[data-obuy]').forEach((b) => (b.onclick = () => act(() => loadBuyers(b.dataset.obuy))));
    box.querySelectorAll('[data-odel]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Hapus penawaran ' + b.dataset.odel + '? Tidak bisa dibatalkan.')) return;
      if (await act(() => api('/v1/admin/offers/' + encodeURIComponent(b.dataset.odel) + '/delete', {}), 'Penawaran dihapus.')) act(loadOffers);
    }));
    return d;
  }

  function defaultContent(kind) {
    if (kind === 'diamonds') return { kind, amount: 100 };
    if (kind === 'cash') return { kind, amount: 500000 };
    if (kind === 'booster') return { kind, booster: offerCat.boosters[0], days: 1 };
    if (kind === 'item') return { kind, item: offerCat.items[0], qty: 1 };
    return { kind: 'theme', themeId: offerCat.themes.length ? offerCat.themes[0].id : '' };
  }
  function selectField(i, f, label, value, options) {
    return '<label>' + esc(label) + '<select data-ci="' + i + '" data-f="' + f + '">' + options.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
  }
  function numField(i, f, label, value) {
    return '<label>' + esc(label) + '<input type="number" min="1" step="1" data-ci="' + i + '" data-f="' + f + '" value="' + esc(value) + '"></label>';
  }
  /** Satu baris isi hadiah (dipakai Penawaran, Kotak Surat, Kode Redeem). */
  function contentRowHtml(c, i) {
    const L = offerCat.limits;
    {
      let fields = '';
      if (c.kind === 'diamonds') fields = numField(i, 'amount', 'Jumlah diamond (maks ' + Number(L.maxDiamonds).toLocaleString('id-ID') + ')', c.amount);
      if (c.kind === 'cash') fields = numField(i, 'amount', 'Uang kas Rp (maks ' + Number(L.maxCash).toLocaleString('id-ID') + ')', c.amount);
      if (c.kind === 'booster') fields = selectField(i, 'booster', 'Booster', c.booster, offerCat.boosters.map((b) => [b, BOOST[b] || b])) + numField(i, 'days', 'Hari (1–' + L.maxDays + ')', c.days);
      if (c.kind === 'item') fields = selectField(i, 'item', 'Item', c.item, offerCat.items.map((x) => [x, x])) + numField(i, 'qty', 'Jumlah (1–' + L.maxQty + ')', c.qty);
      if (c.kind === 'theme') fields = selectField(i, 'themeId', 'Tema yang sudah ada di game', c.themeId, offerCat.themes.map((t) => [t.id, t.name + ' (' + t.category + ')']));
      return '<div class="row offer-row">' + selectField(i, 'kind', 'Jenis', c.kind, KINDS) + fields + '<button type="button" class="danger" data-rm="' + i + '">Hapus</button></div>';
    }
  }
  function renderOfferRows() {
    $('#offerRows').innerHTML = offerRows.map(contentRowHtml).join('') || '<p class="muted">Belum ada isi. Tambahkan minimal 1.</p>';
    renderOfferPreview();
  }
  /** Editor isi hadiah mandiri (Kotak Surat, Kode Redeem): daftar rows diubah langsung. */
  function contentsEditor(holder, rows, emptyText, onChange) {
    const draw = () => { holder.innerHTML = rows.map(contentRowHtml).join('') || '<p class="muted">' + esc(emptyText) + '</p>'; onChange(); };
    holder.oninput = (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.ci !== undefined && t.dataset.f !== 'kind') {
        const c = rows[Number(t.dataset.ci)];
        c[t.dataset.f] = ['amount', 'days', 'qty'].includes(t.dataset.f) ? (t.value === '' ? '' : Number(t.value)) : t.value;
        onChange();
      }
    };
    holder.onchange = (e) => { const t = e.target; if (t.dataset && t.dataset.f === 'kind') { rows[Number(t.dataset.ci)] = defaultContent(t.value); draw(); } };
    holder.onclick = (e) => { const t = e.target; if (t.dataset && t.dataset.rm !== undefined) { rows.splice(Number(t.dataset.rm), 1); draw(); } };
    draw();
    return { add: () => { if (rows.length >= offerCat.limits.maxContents) return toast('Isi maksimal ' + offerCat.limits.maxContents + '.', true); rows.push(defaultContent('diamonds')); draw(); } };
  }
  function readOfferForm(mode) {
    const f = $('#offerForm');
    return {
      mode,
      id: f.oid.value.trim(),
      name: { id: f.nameId.value, en: f.nameEn.value },
      description: { id: f.descId.value, en: f.descEn.value },
      priceKind: f.priceKind.value,
      price: f.price.value,
      limitPerAccount: f.limit.value,
      startsAt: fromWibInput(f.startsAt.value),
      endsAt: fromWibInput(f.endsAt.value),
      badge: { id: f.badgeId.value, en: f.badgeEn.value },
      art: f.art.value,
      sort: f.sort.value,
      contents: offerRows,
    };
  }
  function renderOfferPreview() {
    const f = $('#offerForm');
    if (!f) return;
    const v = readOfferForm('');
    const limit = v.limitPerAccount === '' ? 'tanpa batas pembelian' : 'maks ' + v.limitPerAccount + '× per akun';
    $('#offerPreview').innerHTML =
      '<div class="offer-preview">' + (v.badge.id ? '<span class="pill good">' + esc(v.badge.id) + '</span>' : '') +
      '<h3 style="margin:6px 0 2px">' + esc(v.name.id || '(nama)') + '</h3><p class="muted" style="margin:0 0 8px">' + esc(v.description.id || '(deskripsi)') + '</p>' +
      '<ul style="margin:0 0 8px;padding-left:18px">' + offerRows.map((c) => '<li>' + esc(contentText(c)) + '</li>').join('') + '</ul>' +
      '<b>' + esc(priceText(v.priceKind, v.price)) + '</b> <span class="muted">· ' + esc(limit) + (v.endsAt ? ' · berakhir ' + esc(fmtTime(v.endsAt)) : '') + '</span>' +
      (v.priceKind === 'idr' ? '<p class="muted" style="margin:6px 0 0">Dibayar QRIS. Selama QRIS ditutup, tampil "Segera hadir".</p>' : '') + '</div>';
  }
  function openOfferEditor(def) {
    const mode = def ? 'update' : 'create';
    const d = def || { id: '', name: { id: '', en: '' }, description: { id: '', en: '' }, priceKind: 'idr', price: '', limitPerAccount: 1, startsAt: null, endsAt: null, badge: null, art: 'gift', sort: 0, contents: [defaultContent('diamonds')] };
    offerRows = d.contents.map((c) => ({ ...c }));
    const L = offerCat.limits;
    $('#offerEditor').innerHTML =
      '<section class="card"><h2>' + (def ? 'Ubah penawaran <span class="mono">' + esc(d.id) + '</span> (v' + esc(d.version) + ' → v' + esc(d.version + 1) + ')' : 'Penawaran baru') + '</h2>' +
      (def ? '<p class="muted">Perubahan hanya berlaku untuk pesanan BARU. Pesanan & pembelian yang sudah ada tetap memakai isi lama.</p>' : '<p class="muted">Penawaran baru dibuat NONAKTIF. Nyalakan dari daftar setelah dicek.</p>') +
      '<form id="offerForm" style="display:flex;flex-direction:column;gap:12px">' +
      '<div class="row"><label>ID (huruf kecil, angka, _)<input name="oid" value="' + esc(d.id) + '"' + (def ? ' readonly' : '') + ' required maxlength="40" placeholder="starter_pack"></label>' +
      '<label>Ikon<select name="art">' + offerCat.arts.map((a) => '<option value="' + esc(a) + '"' + (a === d.art ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select></label>' +
      '<label style="flex:0 1 120px">Urutan<input name="sort" type="number" step="1" value="' + esc(d.sort) + '"></label></div>' +
      '<div class="row"><label>Nama (Indonesia)<input name="nameId" maxlength="' + L.maxName + '" value="' + esc(d.name.id) + '" required></label><label>Nama (Inggris, boleh kosong)<input name="nameEn" maxlength="' + L.maxName + '" value="' + esc(d.name.en) + '"></label></div>' +
      '<div class="row"><label>Deskripsi (Indonesia)<textarea name="descId" maxlength="' + L.maxDescription + '" style="font-family:inherit;min-height:70px">' + esc(d.description.id) + '</textarea></label><label>Deskripsi (Inggris)<textarea name="descEn" maxlength="' + L.maxDescription + '" style="font-family:inherit;min-height:70px">' + esc(d.description.en) + '</textarea></label></div>' +
      '<div class="row"><label>Jenis harga<select name="priceKind"><option value="idr"' + (d.priceKind === 'idr' ? ' selected' : '') + '>Rupiah (QRIS)</option><option value="diamonds"' + (d.priceKind === 'diamonds' ? ' selected' : '') + '>Diamond</option></select></label>' +
      '<label>Harga<input name="price" type="number" min="1" step="1" value="' + esc(d.price) + '" required></label>' +
      '<label>Batas per akun (kosong = tanpa batas)<input name="limit" type="number" min="1" step="1" value="' + esc(d.limitPerAccount === null ? '' : d.limitPerAccount) + '"></label></div>' +
      '<div class="row"><label>Mulai (WIB, kosong = langsung)<input name="startsAt" type="datetime-local" value="' + esc(toWibInput(d.startsAt)) + '"></label><label>Berakhir (WIB, kosong = tanpa akhir)<input name="endsAt" type="datetime-local" value="' + esc(toWibInput(d.endsAt)) + '"></label></div>' +
      '<div class="row"><label>Badge (Indonesia, maks ' + L.maxBadge + ')<input name="badgeId" maxlength="' + L.maxBadge + '" value="' + esc(d.badge ? d.badge.id : '') + '" placeholder="Hemat 70%"></label><label>Badge (Inggris)<input name="badgeEn" maxlength="' + L.maxBadge + '" value="' + esc(d.badge ? d.badge.en : '') + '"></label></div>' +
      '<div><b>Isi paket</b> <span class="muted">(1–' + L.maxContents + ' isi. Tema hanya yang sudah ada di game.)</span><div id="offerRows" style="display:flex;flex-direction:column;gap:8px;margin-top:8px"></div>' +
      '<button type="button" id="offerAdd" style="margin-top:8px">+ Tambah isi</button></div>' +
      '<div><b>Pratinjau kartu</b><div id="offerPreview" style="margin-top:8px"></div></div>' +
      '<div id="offerProblems"></div>' +
      '<div class="row"><button class="primary" type="submit">Simpan</button><button type="button" id="offerCancel">Batal</button></div>' +
      '</form></section>';
    const f = $('#offerForm');
    renderOfferRows();
    f.oninput = (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.ci !== undefined && t.dataset.f !== 'kind') {
        const c = offerRows[Number(t.dataset.ci)];
        c[t.dataset.f] = ['amount', 'days', 'qty'].includes(t.dataset.f) ? (t.value === '' ? '' : Number(t.value)) : t.value;
      }
      renderOfferPreview();
    };
    f.onchange = (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.f === 'kind') { offerRows[Number(t.dataset.ci)] = defaultContent(t.value); renderOfferRows(); }
    };
    f.onclick = (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.rm !== undefined) { offerRows.splice(Number(t.dataset.rm), 1); renderOfferRows(); }
    };
    $('#offerAdd').onclick = () => { if (offerRows.length >= L.maxContents) return toast('Isi paket maksimal ' + L.maxContents + '.', true); offerRows.push(defaultContent('diamonds')); renderOfferRows(); };
    $('#offerCancel').onclick = () => { $('#offerEditor').innerHTML = ''; };
    f.onsubmit = async (e) => {
      e.preventDefault();
      $('#offerProblems').innerHTML = '';
      try {
        const r = await api('/v1/admin/offers', readOfferForm(mode));
        toast((r.created ? 'Penawaran dibuat (nonaktif).' : 'Penawaran disimpan (v' + r.version + ').'));
        $('#offerEditor').innerHTML = '';
        act(loadOffers);
      } catch (err) {
        const list = err.details && err.details.problems ? err.details.problems : [err.message];
        $('#offerProblems').innerHTML = '<div class="card danger-zone" style="padding:10px"><b>Belum bisa disimpan:</b><ul style="margin:6px 0 0;padding-left:18px">' + list.map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul></div>';
      }
    };
    $('#offerEditor').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function loadBuyers(id) {
    const d = await api('/v1/admin/offers/' + encodeURIComponent(id) + '/buyers');
    const over = d.buyers.filter((b) => b.overLimit).length;
    $('#offerBuyers').innerHTML =
      '<section class="card"><h2>Pembeli <span class="mono">' + esc(id) + '</span></h2>' +
      (over ? '<p><span class="pill bad">' + over + ' pembelian melewati batas</span> <span class="muted">Terjadi bila dua perangkat membayar bersamaan. Pembayaran tetap dicatat; putuskan refund di dasbor Midtrans bila perlu.</span></p>' : '') +
      (d.buyers.length ? '<div class="table-wrap"><table><thead><tr><th>Waktu</th><th>UID</th><th>Harga</th><th>Versi</th><th>Isi masuk dompet</th><th>ID pembelian</th></tr></thead><tbody>' +
        d.buyers.map((b) => '<tr><td>' + fmtTime(b.purchased_at) + '</td><td class="mono"><button class="link" data-uid="' + esc(b.uid) + '">' + esc(b.uid) + '</button>' + (b.overLimit ? ' <span class="pill bad">lewat batas</span>' : '') + '</td><td>' + esc(priceText(b.price_kind, b.price)) + '</td><td>v' + esc(b.offer_version) + '</td><td>' + (b.credited_at ? fmtTime(b.credited_at) : '<span class="pill">menunggu klaim</span>') + '</td><td class="mono">' + esc(b.purchase_id) + '</td></tr>').join('') +
        '</tbody></table></div>' : '<p class="muted">Belum ada pembeli.</p>') +
      (d.overLimitEvents.length ? '<details style="margin-top:8px"><summary class="muted">Catatan lewat batas (' + d.overLimitEvents.length + ')</summary>' + table(d.overLimitEvents.map((e) => ({ pesanan: e.order_id, waktu: fmtTime(e.received_at), catatan: e.note }))) + '</details>' : '') +
      '</section>';
    bindUidLinks($('#offerBuyers'));
    $('#offerBuyers').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return d;
  }

  // ---------------- Kotak Surat (0.29.0)
  let mailRows = [];
  function mailStatus(m, now) {
    if (m.broken) return '<span class="pill bad">rusak</span>';
    if (m.revokedAt) return '<span class="pill">ditarik</span>';
    if (m.startsAt > now) return '<span class="pill">terjadwal</span>';
    if (m.expiresAt !== null && m.expiresAt <= now) return '<span class="pill">kedaluwarsa</span>';
    return '<span class="pill good">aktif</span>';
  }
  async function loadMail() {
    const d = await api('/v1/admin/mail');
    offerCat = d.catalog;
    const ML = d.catalog.mail;
    const now = d.now;
    const rows = d.mail.map((m) => '<tr><td><b>' + esc(m.title ? m.title.id : m.id) + '</b><div class="mono muted">' + esc(m.id) + '</div></td>' +
      '<td>' + (m.audience === 'all' ? 'Semua akun' + (m.newAccounts ? '' : ' <span class="muted">(yang sudah ada)</span>') : esc(m.targets) + ' UID') + '</td>' +
      '<td>' + (m.contents.length ? m.contents.map((c) => esc(contentText(c))).join('<br>') : '<span class="muted">pengumuman</span>') + '</td>' +
      '<td class="muted">' + fmtTime(m.startsAt) + ' → ' + (m.expiresAt === null ? 'tanpa batas' : fmtTime(m.expiresAt)) + '</td>' +
      '<td>' + mailStatus(m, now) + '</td><td>' + esc(m.read) + '</td><td>' + (m.contents.length ? esc(m.claimed) : '–') + '</td>' +
      '<td><div class="row" style="gap:6px">' + (m.audience === 'uids' ? '<button type="button" data-mtargets="' + esc(m.id) + '">Penerima</button>' : '') +
      (m.revokedAt ? '' : '<button type="button" class="danger" data-mrevoke="' + esc(m.id) + '">Tarik</button>') + '</div></td></tr>').join('');
    $('#tab-mail').innerHTML =
      '<section class="card"><h2>Kirim surat</h2>' +
      '<p class="muted">Surat tampil di Kotak Surat game. Hadiah diklaim pemain yang login (sekali per akun). Teks ditampilkan apa adanya (HTML tidak dijalankan). Surat yang ditarik hilang dari kotak surat; hadiah yang sudah diklaim tetap. Surat sistem season (berakhir, dimulai, hadiah season lalu) dibuat otomatis, tidak perlu dikirim dari sini. Panduan: <span class="mono">docs/premium/KOTAK-SURAT-REDEEM.md</span>.</p>' +
      '<form id="mailForm" style="display:flex;flex-direction:column;gap:12px">' +
      '<div class="row"><label>Penerima<select name="audience"><option value="all">Semua akun</option><option value="uids">Daftar UID</option></select></label>' +
      '<label id="mailNewWrap"><span><input type="checkbox" name="newAccounts" checked> Akun yang dibuat setelah dikirim juga menerima</span></label></div>' +
      '<label id="mailUidsWrap" class="hidden">Daftar UID (tempel; pisahkan dengan baris baru, spasi, atau koma; maks ' + esc(ML.targets) + ')<textarea name="uids" class="mono" style="min-height:90px"></textarea></label>' +
      '<div class="row"><label>Judul (Indonesia)<input name="titleId" maxlength="' + esc(ML.title) + '" required></label><label>Judul (Inggris, boleh kosong)<input name="titleEn" maxlength="' + esc(ML.title) + '"></label></div>' +
      '<div class="row"><label>Isi (Indonesia)<textarea name="bodyId" maxlength="' + esc(ML.body) + '" style="font-family:inherit;min-height:90px" required></textarea></label><label>Isi (Inggris)<textarea name="bodyEn" maxlength="' + esc(ML.body) + '" style="font-family:inherit;min-height:90px"></textarea></label></div>' +
      '<div><b>Hadiah</b> <span class="muted">(boleh kosong = pengumuman)</span><div id="mailRows" style="display:flex;flex-direction:column;gap:8px;margin-top:8px"></div><button type="button" id="mailAdd" style="margin-top:8px">+ Tambah hadiah</button></div>' +
      '<div class="row"><label>Mulai (WIB, kosong = sekarang)<input name="startsAt" type="datetime-local"></label><label>Kedaluwarsa (WIB, kosong = tanpa batas)<input name="expiresAt" type="datetime-local"></label></div>' +
      '<div id="mailPreview"></div>' +
      '<div class="row"><button type="button" id="mailCheck">Pratinjau</button><button class="primary" type="submit">Kirim</button></div>' +
      '</form></section>' +
      '<section class="card"><h2>Surat terkirim (200 terbaru)</h2>' + (d.mail.length ? '<div class="table-wrap"><table><thead><tr><th>Surat</th><th>Penerima</th><th>Hadiah</th><th>Berlaku (WIB)</th><th>Status</th><th>Dibaca</th><th>Diklaim</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">Belum ada surat.</p>') + '</section>' +
      '<div id="mailTargets"></div>';
    const f = $('#mailForm');
    mailRows = [];
    const ed = contentsEditor($('#mailRows'), mailRows, 'Tanpa hadiah (pengumuman).', () => {});
    $('#mailAdd').onclick = () => ed.add();
    const syncAudience = () => { const u = f.audience.value === 'uids'; $('#mailUidsWrap').classList.toggle('hidden', !u); $('#mailNewWrap').classList.toggle('hidden', u); };
    f.audience.onchange = syncAudience;
    syncAudience();
    const read = (preview) => ({ preview, audience: f.audience.value, uids: f.uids.value, newAccounts: f.newAccounts.checked, title: { id: f.titleId.value, en: f.titleEn.value }, body: { id: f.bodyId.value, en: f.bodyEn.value }, contents: mailRows, startsAt: fromWibInput(f.startsAt.value), expiresAt: fromWibInput(f.expiresAt.value) });
    const show = (html) => { $('#mailPreview').innerHTML = html; };
    const problems = (err) => show('<div class="card danger-zone" style="padding:10px"><b>Belum bisa dikirim:</b><ul style="margin:6px 0 0;padding-left:18px">' + (err.details && err.details.problems ? err.details.problems : [err.message]).map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul></div>');
    const who = (r) => (r.audience === 'all' ? 'semua akun' + (r.newAccounts ? ' (termasuk akun baru)' : ' yang sudah ada') : r.targets + ' UID');
    $('#mailCheck').onclick = async () => {
      try {
        const r = await api('/v1/admin/mail', read(true));
        show('<div class="offer-preview"><b>' + esc(r.title.id) + '</b><p style="white-space:pre-wrap;margin:6px 0">' + esc(r.body.id) + '</p>' +
          (r.contents.length ? '<ul style="margin:0 0 8px;padding-left:18px">' + r.contents.map((c) => '<li>' + esc(contentText(c)) + '</li>').join('') + '</ul>' : '<p class="muted">Pengumuman (tanpa hadiah).</p>') +
          '<p class="muted" style="margin:0">Untuk ' + esc(who(r)) + ' · ' + fmtTime(r.startsAt) + ' → ' + (r.expiresAt === null ? 'tanpa batas' : fmtTime(r.expiresAt)) + '</p></div>');
      } catch (err) { problems(err); }
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      let r;
      try { r = await api('/v1/admin/mail', read(true)); } catch (err) { return problems(err); }
      if (!confirm('Kirim surat "' + r.title.id + '" ke ' + who(r) + '?' + (r.contents.length ? ' Berisi ' + r.contents.length + ' hadiah.' : ''))) return;
      try { await api('/v1/admin/mail', read(false)); toast('Surat dikirim.'); act(loadMail); } catch (err) { problems(err); }
    };
    const box = $('#tab-mail');
    box.querySelectorAll('[data-mrevoke]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Tarik surat ' + b.dataset.mrevoke + '? Surat hilang dari kotak surat pemain; hadiah yang sudah diklaim tetap.')) return;
      if (await act(() => api('/v1/admin/mail/' + encodeURIComponent(b.dataset.mrevoke) + '/revoke', {}), 'Surat ditarik.')) act(loadMail);
    }));
    box.querySelectorAll('[data-mtargets]').forEach((b) => (b.onclick = () => act(async () => {
      const t = await api('/v1/admin/mail/' + encodeURIComponent(b.dataset.mtargets) + '/targets');
      $('#mailTargets').innerHTML = '<section class="card"><h2>Penerima <span class="mono">' + esc(t.id) + '</span></h2>' + (t.uids.length ? '<div class="mono" style="white-space:pre-wrap">' + t.uids.map((u) => '<button class="link" data-uid="' + esc(u) + '">' + esc(u) + '</button>').join('<br>') + '</div>' : '<p class="muted">Kosong.</p>') + '</section>';
      bindUidLinks($('#mailTargets'));
      return t;
    })));
    return d;
  }

  // ---------------- Kode Redeem (0.29.0)
  let redeemRows = [];
  function redeemStatus(c, now) {
    if (c.broken) return '<span class="pill bad">rusak</span>';
    if (!c.active) return '<span class="pill">nonaktif</span>';
    if (c.startsAt !== null && c.startsAt > now) return '<span class="pill">terjadwal</span>';
    if (c.expiresAt !== null && c.expiresAt <= now) return '<span class="pill">kedaluwarsa</span>';
    if (c.maxUses !== null && c.uses >= c.maxUses) return '<span class="pill">habis</span>';
    return '<span class="pill good">aktif</span>';
  }
  function downloadCsv(name, codes) {
    const blob = new Blob(['kode\\n' + codes.join('\\n') + '\\n'], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function loadRedeem() {
    const d = await api('/v1/admin/redeem');
    offerCat = d.catalog;
    const L = d.limits;
    const now = d.now;
    const rows = d.codes.map((c) => '<tr><td><b class="mono">' + esc(c.kind === 'shared' ? c.code : c.count + ' kode unik') + '</b><div class="muted">' + esc(c.title ? c.title.id : '') + '</div>' + (c.kind === 'single' ? '<div class="mono muted">' + esc(c.key) + '</div>' : '') + '</td>' +
      '<td>' + c.contents.map((x) => esc(contentText(x))).join('<br>') + '</td>' +
      '<td>' + esc(c.uses) + ' / ' + (c.maxUses === null ? 'tanpa batas' : esc(c.maxUses)) + '</td>' +
      '<td class="muted">' + (c.startsAt === null ? 'sekarang' : fmtTime(c.startsAt)) + ' → ' + (c.expiresAt === null ? 'tanpa batas' : fmtTime(c.expiresAt)) + '</td>' +
      '<td>' + redeemStatus(c, now) + '</td>' +
      '<td><div class="row" style="gap:6px"><button type="button" data-ruses="' + esc(c.key) + '">Pemakai</button>' +
      '<button type="button"' + (c.active ? ' class="danger"' : '') + ' data-ract="' + esc(c.key) + '" data-on="' + (c.active ? '0' : '1') + '">' + (c.active ? 'Nonaktifkan' : 'Aktifkan') + '</button></div></td></tr>').join('');
    $('#tab-redeem').innerHTML =
      '<section class="card"><h2>Buat kode</h2>' +
      '<p class="muted">Pemain mengetik kode di game (panel Akun atau Kotak Surat). Bila berlaku, hadiahnya dikirim sebagai surat pribadi ke Kotak Surat lalu diklaim di sana. Satu akun hanya bisa memakai satu kode sekali. <b>Kode bersama</b> = satu kode untuk banyak orang (mis. untuk media sosial), bisa diberi batas total. <b>Kode unik</b> = N kode acak sekali pakai (' + esc(L.uniqueLength) + ' huruf, tanpa O/0/I/1), diunduh sebagai CSV. Panduan: <span class="mono">docs/premium/KOTAK-SURAT-REDEEM.md</span>.</p>' +
      '<form id="redeemForm" style="display:flex;flex-direction:column;gap:12px">' +
      '<div class="row"><label>Jenis<select name="kind"><option value="shared">Kode bersama</option><option value="single">Kode unik (sekali pakai)</option></select></label>' +
      '<label id="rCodeWrap">Kode (huruf/angka ' + esc(L.minLength) + '–' + esc(L.maxLength) + ')<input name="code" class="mono" style="text-transform:uppercase" maxlength="40"></label>' +
      '<label id="rMaxWrap">Batas total pemakaian (kosong = tanpa batas)<input name="maxUses" type="number" min="1" step="1"></label>' +
      '<label id="rCountWrap" class="hidden">Jumlah kode (1–' + esc(L.uniquePerBatch) + ')<input name="count" type="number" min="1" max="' + esc(L.uniquePerBatch) + '" step="1" value="10"></label></div>' +
      '<div class="row"><label>Judul surat hadiah (Indonesia)<input name="titleId" maxlength="80" required></label><label>Judul (Inggris, boleh kosong)<input name="titleEn" maxlength="80"></label></div>' +
      '<div><b>Hadiah</b><div id="redeemRows" style="display:flex;flex-direction:column;gap:8px;margin-top:8px"></div><button type="button" id="redeemAdd" style="margin-top:8px">+ Tambah hadiah</button></div>' +
      '<div class="row"><label>Mulai berlaku (WIB, kosong = sekarang)<input name="startsAt" type="datetime-local"></label><label>Berakhir (WIB, kosong = tanpa batas)<input name="expiresAt" type="datetime-local"></label></div>' +
      '<div id="redeemPreview"></div>' +
      '<div class="row"><button type="button" id="redeemCheck">Pratinjau</button><button class="primary" type="submit">Buat kode</button></div>' +
      '</form></section>' +
      '<section class="card"><h2>Daftar kode</h2>' + (d.codes.length ? '<div class="table-wrap"><table><thead><tr><th>Kode</th><th>Hadiah</th><th>Dipakai</th><th>Berlaku (WIB)</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">Belum ada kode.</p>') + '</section>' +
      '<div id="redeemUses"></div>';
    const f = $('#redeemForm');
    redeemRows = [defaultContent('diamonds')];
    const ed = contentsEditor($('#redeemRows'), redeemRows, 'Tambahkan minimal 1 hadiah.', () => {});
    $('#redeemAdd').onclick = () => ed.add();
    const syncKind = () => { const one = f.kind.value === 'single'; $('#rCodeWrap').classList.toggle('hidden', one); $('#rMaxWrap').classList.toggle('hidden', one); $('#rCountWrap').classList.toggle('hidden', !one); };
    f.kind.onchange = syncKind;
    syncKind();
    const read = (preview) => ({ preview, kind: f.kind.value, code: f.code.value, maxUses: f.maxUses.value, count: f.count.value, title: { id: f.titleId.value, en: f.titleEn.value }, contents: redeemRows, startsAt: fromWibInput(f.startsAt.value), expiresAt: fromWibInput(f.expiresAt.value) });
    const show = (html) => { $('#redeemPreview').innerHTML = html; };
    const problems = (err) => show('<div class="card danger-zone" style="padding:10px"><b>Belum bisa dibuat:</b><ul style="margin:6px 0 0;padding-left:18px">' + (err.details && err.details.problems ? err.details.problems : [err.message]).map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul></div>');
    const what = (r) => (r.kind === 'shared' ? 'kode ' + r.code + (r.maxUses === null ? ' (tanpa batas)' : ' (maks ' + r.maxUses + ' akun)') : r.count + ' kode unik');
    $('#redeemCheck').onclick = async () => {
      try {
        const r = await api('/v1/admin/redeem', read(true));
        show('<div class="offer-preview"><b>' + esc(what(r)) + '</b><p style="margin:6px 0">Surat: ' + esc(r.title.id) + '</p><ul style="margin:0 0 8px;padding-left:18px">' + r.contents.map((c) => '<li>' + esc(contentText(c)) + '</li>').join('') + '</ul>' +
          '<p class="muted" style="margin:0">' + (r.startsAt === null ? 'sekarang' : fmtTime(r.startsAt)) + ' → ' + (r.expiresAt === null ? 'tanpa batas' : fmtTime(r.expiresAt)) + '</p></div>');
      } catch (err) { problems(err); }
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      let r;
      try { r = await api('/v1/admin/redeem', read(true)); } catch (err) { return problems(err); }
      if (!confirm('Buat ' + what(r) + '?')) return;
      try {
        const res = await api('/v1/admin/redeem', read(false));
        if (res.kind === 'single') downloadCsv('kode-redeem-' + res.key + '.csv', res.codes);
        toast(res.kind === 'single' ? res.codes.length + ' kode dibuat. File CSV diunduh; simpan baik-baik.' : 'Kode ' + res.codes[0] + ' dibuat.');
        act(loadRedeem);
      } catch (err) { problems(err); }
    };
    const box = $('#tab-redeem');
    box.querySelectorAll('[data-ract]').forEach((b) => (b.onclick = async () => {
      const on = b.dataset.on === '1';
      if (!on && !confirm('Nonaktifkan ' + b.dataset.ract + '? Kode tidak bisa ditukar lagi; hadiah yang sudah dikirim tetap.')) return;
      if (await act(() => api('/v1/admin/redeem/' + encodeURIComponent(b.dataset.ract) + '/active', { active: on }), on ? 'Kode diaktifkan.' : 'Kode dinonaktifkan.')) act(loadRedeem);
    }));
    box.querySelectorAll('[data-ruses]').forEach((b) => (b.onclick = () => act(async () => {
      const t = await api('/v1/admin/redeem/' + encodeURIComponent(b.dataset.ruses) + '/uses');
      $('#redeemUses').innerHTML = '<section class="card"><h2>Pemakai <span class="mono">' + esc(t.key) + '</span></h2>' + (t.uses.length ? '<div class="table-wrap"><table><thead><tr><th>Kode</th><th>UID</th><th>Waktu (WIB)</th><th>Surat</th></tr></thead><tbody>' +
        t.uses.map((u) => '<tr><td class="mono">' + esc(u.code) + '</td><td>' + (u.uid.indexOf('deleted:') === 0 ? '<span class="muted">akun dihapus</span>' : '<button class="link mono" data-uid="' + esc(u.uid) + '">' + esc(u.uid) + '</button>') + '</td><td class="muted">' + fmtTime(u.usedAt) + '</td><td class="mono muted">' + esc(u.mailId) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Belum ada yang memakai.</p>') + '</section>';
      bindUidLinks($('#redeemUses'));
      return t;
    })));
    return d;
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
