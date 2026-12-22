# Versi demo untuk peninjauan Midtrans

Midtrans meminta (1) akun untuk menguji transaksi dan (2) dokumen alur transaksi berisi screenshot.
Pembelian di game utama masih ditutup, jadi penguji memakai situs demo terpisah:
**https://juragan-demo.itoram004.workers.dev**

| | Game utama | Demo |
| --- | --- | --- |
| Server pembayaran | produksi (`juragan-payments-prod`), pembelian ditutup | sandbox (`juragan-payments`), pembelian terbuka |
| Login | Firebase | Firebase yang sama |
| Save, skor, kunci sesi | Firestore | hanya di browser penguji (`src/cloud/demoBackend.ts`) |
| Uang sungguhan | ya, setelah aktif | tidak ada |

Item sandbox tidak ikut ke game utama karena database pembayaran dan save-nya terpisah.

## Memasang

Dari folder utama proyek, di komputer yang punya `.env.local` (berisi `VITE_FIREBASE_*`):

```
npm install
npm run demo:deploy
```

Perintah ini membangun `dist-demo/`, memeriksanya, menjalankan migrasi + deploy server **sandbox**, lalu memasang
situs demo. Server produksi dan GitHub Pages tidak disentuh. Bila diminta login: `cd server/payments` lalu
`npx wrangler login`.

## Cara penguji membayar

1. Masuk dengan akun uji (ikon 👤), buka Toko Premium → Diamond, pilih paket, tekan **Bayar dengan QRIS**.
2. Tekan **Salin URL QR**, lalu **Buka simulator QRIS Midtrans**.
3. Tempel URL, pindai, lalu selesaikan pembayaran di simulator.
4. Kembali ke game: status berubah menjadi berhasil dan diamond masuk.

## Akun uji

Buat akun khusus dengan sandi yang tidak dipakai di tempat lain. Jangan menulis sandinya di repo. Jangan pernah
memberikan `ADMIN_TOKEN`, Server Key, atau akun pribadi.

## Setelah akun Midtrans disetujui

Hapus situs demo: `cd server/payments` lalu `npx wrangler delete --config ../demo/wrangler.toml`. Ganti sandi akun uji.
