/**
 * Paket peninjauan Midtrans (docs/premium/HANDOVER-MIDTRANS.md). Butuh: npm i --no-save playwright
 *   node scripts/midtrans-kit.mjs akun       → daftar akun uji di situs demo, keluar, lalu masuk lagi
 *   node scripts/midtrans-kit.mjs transaksi  → beli Starter Diamond lewat simulator Midtrans + screenshot 01–10
 *   node scripts/midtrans-kit.mjs desktop    → screenshot 11
 *   node scripts/midtrans-kit.mjs pdf        → PDF dari screenshot + midtrans-kit/data.json
 *                                              { usaha, pemilik, email, telepon, refund? }; belum lengkap = DRAF
 *   node scripts/midtrans-kit.mjs cek        → masuk memakai email & sandi yang dibaca dari PDF, periksa semua link
 *                                              (butuh Python + pymupdf)
 * Hasilnya di midtrans-kit/ (di-gitignore karena memuat sandi akun uji). Sandi tidak pernah dicetak.
 */
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const DEMO = 'https://juragan-demo.itoram004.workers.dev';
const SANDBOX = 'https://juragan-payments.itoram004.workers.dev';
const GAME = 'https://altana.my.id/index.php?play=juragan-angkringan';
const SIMULATOR = 'https://simulator.sandbox.midtrans.com/v2/qris/index';
const KIT = 'midtrans-kit';
const PDF = `${KIT}/Dokumen-Midtrans-Juragan-Angkringan.pdf`;
const DRAF = `${KIT}/DRAF-belum-lengkap.pdf`;
const SHOTS = `${KIT}/screenshot`;
const AKUN = `${KIT}/akun.json`;
const EMAILS = ['penguji.midtrans@altana.my.id', 'penguji.midtrans2@altana.my.id'];
mkdirSync(SHOTS, { recursive: true });

let akun = existsSync(AKUN) ? JSON.parse(readFileSync(AKUN, 'utf8')) : null;
const log = (...a) => console.log(...a);

function buatSandi() {
  const huruf = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    let s = '';
    while (s.length < 14) for (const b of randomBytes(32)) if (s.length < 14 && b < 256 - (256 % huruf.length)) s += huruf[b % huruf.length];
    if (/[a-z]/.test(s) && /[A-Z]/.test(s) && /\d/.test(s)) return s;
  }
}

async function buka(browser, opsi = {}) {
  const ctx = await browser.newContext({ locale: 'id-ID', timezoneId: 'Asia/Jakarta', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'], ...opsi });
  ctx.setDefaultTimeout(20_000);
  const page = await ctx.newPage();
  page.on('response', (r) => {
    if (r.url().startsWith(SANDBOX) && r.status() >= 400) log(`  [server] ${r.status()} ${new URL(r.url()).pathname}`);
  });
  await page.goto(DEMO, { waitUntil: 'load' });
  await page.locator('.main-menu.is-visible').waitFor({ timeout: 40_000 });
  await page.waitForTimeout(1500);
  await tutupModal(page);
  return { ctx, page };
}

/** Catatan pembaruan muncul sendiri di kunjungan pertama. */
async function tutupModal(page) {
  for (let i = 0; i < 4 && (await page.locator('.layer-modal .modal').count()); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }
}

async function foto(page, nama) {
  await page.waitForFunction(() => !document.querySelector('.layer-toast .toast'), null, { timeout: 20_000 }).catch(() => log('  (notifikasi masih tampil)'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${nama}.png` });
  log(`  foto ${nama}`);
}

/** Isi formulir akun. Firebase yang baru termuat menggambar ulang formulir, jadi isinya diperiksa sebelum dikirim. */
async function isiAkun(page, email, sandi, daftar) {
  await page.locator('.account-btn').click();
  await page.waitForTimeout(2500);
  if (daftar) await page.getByRole('tab', { name: 'Daftar baru' }).click();
  for (let i = 0; i < 4; i++) {
    await page.locator('.account-form input[type=email]').fill(email);
    await page.locator('.account-form input[type=password]').fill(sandi);
    await page.waitForTimeout(700);
    const e = await page.locator('.account-form input[type=email]').inputValue();
    const s = await page.locator('.account-form input[type=password]').inputValue();
    if (e === email && s === sandi) return;
  }
  throw new Error('Formulir akun terus kosong.');
}

async function kirimAkun(page) {
  await page.locator('.account-form button[type=submit]').click();
  await page.locator('.account-card, .account-msg.is-bad').first().waitFor();
  return (await page.locator('.account-card').count()) ? null : page.locator('.account-msg').innerText();
}

async function masuk(page, sebelumKirim) {
  await isiAkun(page, akun.email, akun.sandi, false);
  await sebelumKirim?.();
  const galat = await kirimAkun(page);
  if (galat) throw new Error(`Masuk gagal: ${galat}`);
  await page.locator('.account-sync.is-synced').waitFor().catch(() => log('  (sinkron belum selesai)'));
}

async function perintahAkun(browser) {
  const { ctx, page } = await buka(browser);
  if (!akun) {
    for (const email of EMAILS) {
      const calon = { email, sandi: buatSandi() };
      akun = calon;
      await isiAkun(page, email, calon.sandi, true);
      const galat = await kirimAkun(page);
      if (!galat) {
        writeFileSync(AKUN, JSON.stringify({ ...calon, dibuat: new Date().toISOString() }, null, 2));
        log(`Akun dibuat: ${email}`);
        break;
      }
      log(`Daftar ${email} ditolak: ${galat}`);
      akun = null;
      await tutupModal(page);
      if (!/sudah|terdaftar|dipakai/i.test(galat)) break;
    }
    if (!akun) throw new Error('Akun uji tidak bisa dibuat.');
    await page.waitForTimeout(2500);
    await page.getByRole('button', { name: 'Keluar akun' }).click();
    await page.locator('.account-form').waitFor();
    log('Keluar akun: ok');
    await tutupModal(page);
  } else log(`Memakai akun yang sudah ada: ${akun.email}`);
  await masuk(page);
  log('Masuk lagi: ok');
  await ctx.close();
}

async function bukaDiamond(page) {
  await page.getByRole('button', { name: 'Toko Premium' }).first().click();
  await page.locator('.sheet-store').waitFor();
  await page.waitForTimeout(2500);
  await page.locator('.sheet-store').getByRole('tab', { name: 'Diamond', exact: true }).click();
  await page.waitForTimeout(500);
}
const saldo = async (page) => Number((await page.locator('.sheet-store .pm-body .panel-note').first().innerText()).match(/sekarang: ([\d.]+)/)[1].replace(/\./g, ''));
const kartuStarter = (page) => page.locator('.sheet-store .pm-card').filter({ hasText: 'Starter Diamond' });

async function perintahTransaksi(browser) {
  if (!akun) throw new Error('Jalankan "akun" dulu.');
  const { ctx, page } = await buka(browser);
  await foto(page, '01-beranda');
  await masuk(page, () => foto(page, '02-login'));
  await foto(page, '03-akun');
  await tutupModal(page);
  await bukaDiamond(page);
  const awal = await saldo(page);
  log(`Saldo awal: ${awal}`);
  await kartuStarter(page).scrollIntoViewIfNeeded();
  await foto(page, '04-katalog');

  await kartuStarter(page).locator('.pm-rp-btn').click();
  await page.locator('.pm-confirm').waitFor();
  await foto(page, '05-konfirmasi');
  const jawaban = page.waitForResponse((r) => r.url().startsWith(SANDBOX) && r.request().method() === 'POST' && /order/.test(r.url()));
  await page.locator('.pm-confirm').getByRole('button', { name: 'Bayar dengan QRIS' }).click();
  const r = await jawaban;
  if (!r.ok()) throw new Error(`Pesanan ditolak server: ${r.status()} ${(await r.text()).slice(0, 200)}`);
  await page.locator('.pm-qris .pm-qr svg').waitFor();
  const idPesanan = (await page.locator('.pm-order-id').innerText()).split(':').pop().trim();
  log(`ID pesanan: ${idPesanan}`);
  await foto(page, '06-qris');

  await page.getByRole('button', { name: '1. Salin URL QR' }).click();
  await page.waitForTimeout(500);
  const urlQr = await page.evaluate(() => navigator.clipboard.readText());
  if (!/^https:\/\/[\w.-]*midtrans\.com\//.test(urlQr)) throw new Error('URL QR yang disalin bukan dari Midtrans.');
  const tab = ctx.waitForEvent('page');
  await page.getByRole('link', { name: '2. Buka simulator QRIS Midtrans' }).click();
  const sim = await tab;
  await sim.waitForLoadState('load');
  await sim.locator('#qrCodeUrl').fill(urlQr);
  await sim.locator('#qrCodeUrl').scrollIntoViewIfNeeded();
  await foto(sim, '07-simulator');
  await sim.locator('input[type=submit][value="Scan QR"]').click();
  await sim.waitForLoadState('load');
  await sim.waitForTimeout(1000);
  await foto(sim, '07b-simulator-bayar');
  const bayar = sim.locator('main input[type=submit], form input[type=submit], form button[type=submit], button').filter({ visible: true });
  const label = await bayar.evaluateAll((ns) => ns.map((n) => n.value || n.textContent.trim()));
  const i = label.findIndex((t) => /^(pay|bayar)/i.test(t));
  if (i < 0) throw new Error(`Tombol bayar tidak ditemukan di simulator. Ada: ${label.join(' | ')}`);
  await bayar.nth(i).click();
  await sim.waitForLoadState('load');
  await sim.getByText('PAID', { exact: true }).waitFor();
  await foto(sim, '08-simulator-berhasil');

  await page.bringToFront();
  const lunas = page.locator('.pm-qris-status.is-paid');
  await lunas.waitFor({ timeout: 25_000 }).catch(async () => {
    log('  belum lunas otomatis, menekan "Cek status"');
    await page.locator('.pm-qris').getByRole('button', { name: 'Cek status' }).click();
    await lunas.waitFor();
  });
  await foto(page, '09-berhasil');
  await page.locator('.pm-qris').getByRole('button', { name: 'Tutup' }).last().click();
  await page.waitForTimeout(1500);
  const akhir = await saldo(page);
  log(`Saldo akhir: ${akhir}`);
  await page.locator('.pm-history .pm-ledger-row').first().scrollIntoViewIfNeeded();
  await foto(page, '10-diamond-masuk');
  const riwayat = (await page.locator('.pm-history .pm-ledger-row').first().innerText()).replace(/\n+/g, ' · ');
  log(`Riwayat: ${riwayat}`);
  if (akhir !== awal + 60) throw new Error(`Saldo seharusnya ${awal + 60}, ternyata ${akhir}.`);
  if (!/Lunas/i.test(riwayat)) throw new Error('Riwayat tidak menampilkan "Lunas".');
  writeFileSync(`${KIT}/hasil.json`, JSON.stringify({ idPesanan, awal, akhir, riwayat, waktu: new Date().toISOString() }, null, 2));
  await ctx.close();
}

async function perintahDesktop(browser) {
  if (!akun) throw new Error('Jalankan "akun" dulu.');
  const { ctx, page } = await buka(browser, { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
  await masuk(page);
  await tutupModal(page);
  await bukaDiamond(page);
  await foto(page, '11-desktop');
  await ctx.close();
}

const aman = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;
const tautan = (u) => `<a href="${aman(u)}">${aman(u)}</a>`;

async function perintahPdf(browser) {
  if (!akun || !existsSync(`${KIT}/hasil.json`)) throw new Error('Jalankan "akun", "transaksi", dan "desktop" dulu.');
  const { runnerImport } = await import('vite');
  const { SERVER_PRODUCTS } = (await runnerImport('./server/payments/src/catalog.ts')).module;
  const hasil = JSON.parse(readFileSync(`${KIT}/hasil.json`, 'utf8'));
  const data = existsSync(`${KIT}/data.json`) ? JSON.parse(readFileSync(`${KIT}/data.json`, 'utf8')) : {};
  const lengkap = ['usaha', 'pemilik', 'email', 'telepon'].every((k) => data[k]?.trim());
  const isi = (k) => (data[k]?.trim() ? aman(data[k]) : '<mark>[BELUM DIISI]</mark>');
  const gambar = (n) => `data:image/png;base64,${readFileSync(`${SHOTS}/${n}.png`).toString('base64')}`;

  const langkah = [
    ['01-beranda', 'Halaman awal', 'Buka link demo. Tekan ikon orang di kanan atas untuk masuk.'],
    ['02-login', 'Masuk', 'Isi email dan sandi akun uji, lalu tekan "Masuk".'],
    ['03-akun', 'Akun aktif', 'Akun uji sudah masuk. Tekan "Tutup" untuk kembali ke menu.'],
    ['04-katalog', 'Pilih produk', 'Buka "Toko Premium", pilih tab "Diamond", lalu tekan harga paket.'],
    ['05-konfirmasi', 'Konfirmasi', 'Periksa nama produk dan harga, lalu tekan "Bayar dengan QRIS".'],
    ['06-qris', 'QRIS dari Midtrans', 'Tampil kode QRIS, nominal, batas waktu, dan ID pesanan.'],
    ['07-simulator', 'Simulator Midtrans', 'Tempel URL QR di simulator, lalu tekan "Scan QR".'],
    ['07b-simulator-bayar', 'Bayar', 'Periksa rincian di simulator, lalu tekan "Pay".'],
    ['08-simulator-berhasil', 'Status di simulator', 'Simulator menampilkan status "PAID".'],
    ['09-berhasil', 'Pembayaran berhasil', 'Game menampilkan pembayaran berhasil secara otomatis.'],
    ['10-diamond-masuk', 'Diamond masuk', 'Saldo bertambah dan riwayat transaksi menjadi "Lunas".'],
  ];
  const ponsel = ([file, judul, teks], i) =>
    `<figure><figcaption><b><i>${i + 1}</i>${judul}</b><span>${teks}</span></figcaption><img src="${gambar(file)}" alt="${judul}"></figure>`;
  const kartu = langkah.map(ponsel);
  const halaman = [];
  for (let i = 0; i < 10; i += 2) halaman.push(`<section><h2>${i ? 'Alur transaksi (lanjutan)' : '4. Alur transaksi'}</h2><div class="duo">${kartu[i]}${kartu[i + 1]}</div></section>`);
  const jenis = { diamonds: 'Diamond', theme: 'Tema tampilan', pass: 'Pass permanen', perm_booster: 'Booster permanen', monthly_pass: 'Pass satu season (30 hari)' };
  const produk = SERVER_PRODUCTS.filter((p) => !p.rewardOnly);
  const waktu = new Date(hasil.waktu).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Dokumen Midtrans - Juragan Angkringan</title><style>
@page { size: A4; margin: 15mm 16mm 16mm; }
* { box-sizing: border-box; }
body { margin: 0; font: 11.5pt/1.5 'Segoe UI', Arial, sans-serif; color: #1f1f1f; }
section { break-after: page; } section:last-child { break-after: auto; }
h1 { font-size: 23pt; line-height: 1.2; margin: 0 0 1mm; } h2 { font-size: 15.5pt; margin: 0 0 4mm; color: #9a4a12; }
* + h2 { margin-top: 9mm; } p { margin: 0 0 3mm; } .sub { font-size: 12.5pt; margin-bottom: 9mm; color: #444; }
a { color: #9a4a12; overflow-wrap: anywhere; } mark { background: #ffe14d; }
table { width: 100%; border-collapse: collapse; } td, th { text-align: left; padding: 2.1mm 2mm; border-bottom: .3mm solid #ddd; vertical-align: top; }
th { color: #9a4a12; } .kv td:first-child { width: 42mm; color: #555; } .n { text-align: right; white-space: nowrap; }
code { font: 600 14pt Consolas, monospace; } ol, ul { margin: 0; padding-left: 6mm; } li { margin-bottom: 2.6mm; }
.duo { display: grid; grid-template-columns: 1fr 1fr; gap: 10mm; }
figure { margin: 0; } figure img { width: 100%; display: block; border: .3mm solid #ccc; }
figcaption { min-height: 23mm; } figcaption b { display: flex; align-items: center; gap: 2mm; font-size: 12.5pt; } figcaption span { display: block; font-size: 11pt; line-height: 1.4; margin-top: 1mm; }
i { font-style: normal; display: inline-grid; place-items: center; width: 7mm; height: 7mm; border-radius: 50%; background: #9a4a12; color: #fff; font-size: 11pt; flex: none; }
</style></head><body>
<section><h1>Juragan Angkringan</h1><p class="sub">Dokumen akun uji dan alur transaksi untuk peninjauan Midtrans</p>
<h2>1. Ringkasan</h2><table class="kv">
<tr><td>Nama usaha</td><td>${isi('usaha')}</td></tr><tr><td>Pemilik</td><td>${isi('pemilik')}</td></tr>
<tr><td>Kontak</td><td>${isi('email')}<br>${isi('telepon')}</td></tr>
<tr><td>Jenis usaha</td><td>Game web yang menjual item digital di dalam game</td></tr>
<tr><td>Game utama</td><td>${tautan(GAME)}</td></tr><tr><td>Situs demo</td><td>${tautan(DEMO)}</td></tr></table>
<h2>2. Akun uji</h2><table class="kv">
<tr><td>Link demo</td><td>${tautan(DEMO)}</td></tr><tr><td>Email</td><td><code>${aman(akun.email)}</code></td></tr><tr><td>Sandi</td><td><code>${aman(akun.sandi)}</code></td></tr></table>
<p style="margin-top:4mm">Situs demo memakai lingkungan sandbox Midtrans. Tidak ada uang sungguhan yang dipakai.</p></section>
<section><h2>3. Cara tes transaksi</h2><ol>
<li>Buka ${tautan(DEMO)}. Bila muncul catatan pembaruan, tutup dulu.</li>
<li>Tekan ikon orang di kanan atas, isi email dan sandi akun uji, lalu tekan <b>Masuk</b>. Setelah berhasil, tekan <b>Tutup</b>.</li>
<li>Buka <b>Toko Premium</b>, lalu pilih tab <b>Diamond</b>.</li>
<li>Tekan harga paket, misalnya Starter Diamond ${rupiah(produk.find((p) => p.id === 'diamond_starter').price)}, lalu tekan <b>Bayar dengan QRIS</b>.</li>
<li>Pada jendela QRIS, tekan <b>1. Salin URL QR</b>, lalu <b>2. Buka simulator QRIS Midtrans</b>.</li>
<li>Di simulator (${tautan(SIMULATOR)}), tempel URL pada kolom "QR Code Image Url", tekan <b>Scan QR</b>, lalu tekan <b>Pay</b>.</li>
<li>Kembali ke tab game. Status berubah menjadi berhasil dalam beberapa detik. Bila belum, tekan <b>Cek status</b>.</li>
<li>Tutup jendela QRIS. Saldo diamond sudah bertambah dan riwayat transaksi menampilkan "Lunas".</li></ol>
<p style="margin-top:4mm">Paket diamond bisa dibeli berulang kali. Kode QRIS berlaku 15 menit; bila habis, buat pembelian baru.</p></section>
${halaman.join('\n')}
<section><h2>Alur transaksi (lanjutan)</h2><div class="duo">${kartu[10]}<div><h2>Hasil uji transaksi</h2><table>
<tr><td>Produk</td><td>Starter Diamond</td></tr><tr><td>Nominal</td><td>${rupiah(produk.find((p) => p.id === 'diamond_starter').price)}</td></tr><tr><td>ID pesanan</td><td style="overflow-wrap:anywhere">${aman(hasil.idPesanan)}</td></tr>
<tr><td>Saldo awal</td><td>${hasil.awal} diamond</td></tr><tr><td>Saldo akhir</td><td>${hasil.akhir} diamond</td></tr><tr><td>Status</td><td>Lunas</td></tr><tr><td>Waktu</td><td>${waktu} WIB</td></tr></table>
<p style="margin-top:4mm">Screenshot 1 sampai 11 diambil dari satu transaksi sandbox yang sama.</p></div></div></section>
<section><h2>Alur transaksi (lanjutan)</h2><figure><figcaption style="min-height:16mm"><b><i>12</i>Tampilan desktop</b><span>Katalog yang sama di layar komputer. Alur pembayarannya sama dengan di ponsel.</span></figcaption><img src="${gambar('11-desktop')}" alt="Tampilan desktop"></figure></section>
<section><h2>5. Produk dan harga</h2><table><tr><th>Produk</th><th>Jenis</th><th class="n">Harga</th></tr>
${produk.map((p) => `<tr><td>${aman(p.name)}</td><td>${jenis[p.kind]}</td><td class="n">${rupiah(p.price)}</td></tr>`).join('')}</table>
<p style="margin-top:4mm">Angka dalam kurung pada paket diamond adalah jumlah diamond yang diterima, termasuk bonus. Toko juga dapat menampilkan paket penawaran khusus; harga dan isinya terlihat sebelum pembayaran.</p></section>
<section><h2>6. Keterangan</h2><ul>
<li>Pembelian di game utama masih ditutup dan akan dibuka setelah akun produksi Midtrans aktif.</li>
<li>Item dikirim otomatis ke akun pemain setelah server memverifikasi pembayaran. Tidak ada pengiriman barang fisik.</li>
<li>Pembeli harus masuk ke akun, sehingga pembelian tersimpan di akun dan bisa dipulihkan di perangkat lain.</li>
<li>Diamond dan item hanya dipakai di dalam game dan tidak bisa diuangkan.</li>
<li>Lucky Box berisi hadiah acak di dalam game: uang permainan, diamond, item, atau koleksi. Lucky Box bisa didapat gratis setiap hari, sebagai hadiah (termasuk dari Monthly Pass), atau ditukar dengan diamond. Hadiahnya tidak bisa diuangkan.</li>
<li>Monthly Pass berlaku untuk satu season dan tidak diperpanjang otomatis.</li></ul>
${data.refund?.trim() ? `<h2>Kebijakan refund</h2><p style="white-space:pre-line">${aman(data.refund)}</p>` : ''}</section></body></html>`;

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  const path = lengkap ? PDF : DRAF;
  await page.pdf({ path, format: 'A4', printBackground: true, preferCSSPageSize: true });
  log(`${path} · ${(statSync(path).size / 1e6).toFixed(1)} MB${lengkap ? '' : ' · data pemilik/kontak belum lengkap'}`);
}

async function perintahCek(browser) {
  const path = existsSync(PDF) ? PDF : DRAF;
  const kode = 'import sys,json,pymupdf\nd=pymupdf.open(sys.argv[1])\nprint(json.dumps({"teks":"\\n".join(p.get_text() for p in d),"link":sorted({l["uri"] for p in d for l in p.get_links() if l.get("uri")})}))';
  const { teks, link } = JSON.parse(execFileSync('python', ['-c', kode, path], { encoding: 'utf8', maxBuffer: 1e8 }));
  const ambil = (label) => teks.match(new RegExp(`\\n${label}\\s*\\n\\s*(\\S+)`))?.[1];
  akun = { email: ambil('Email'), sandi: ambil('Sandi') };
  if (!akun.email || !akun.sandi) throw new Error('Email/sandi tidak terbaca dari PDF.');
  log(`Memeriksa ${path}`);
  const { ctx, page } = await buka(browser);
  await masuk(page);
  log('Masuk dengan email & sandi dari PDF: ok');
  await ctx.close();
  for (const u of link) log(`  ${(await fetch(u)).status} ${u}`);
  const rahasia = /SB-Mid|Mid-server|Mid-client|AIza[\w-]{30}|ADMIN_TOKEN|eyJ[\w-]{20}/.exec(teks);
  log(rahasia ? 'BAHAYA: ada teks mirip kunci rahasia di PDF!' : 'Tidak ada kunci rahasia di teks PDF.');
  if (rahasia) process.exitCode = 1;
}

const perintah = { akun: perintahAkun, transaksi: perintahTransaksi, desktop: perintahDesktop, pdf: perintahPdf, cek: perintahCek }[process.argv[2]];
if (!perintah) {
  console.error('Pakai: akun | transaksi | desktop | pdf | cek');
  process.exit(1);
}
const browser = await chromium.launch({ channel: 'msedge', headless: !process.argv.includes('--tampil') });
try {
  await perintah(browser);
} catch (e) {
  // Catatan galat Playwright bisa memuat nilai yang diketik: sandi disamarkan dulu.
  const teks = String(e?.message ?? e);
  console.error(`GAGAL: ${akun?.sandi ? teks.replaceAll(akun.sandi, '***') : teks}`);
  for (const ctx of browser.contexts()) for (const [i, p] of ctx.pages().entries()) await p.screenshot({ path: `${KIT}/debug-${i}.png` }).catch(() => undefined);
  process.exitCode = 1;
} finally {
  await browser.close();
}
