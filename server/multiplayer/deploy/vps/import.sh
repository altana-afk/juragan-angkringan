#!/usr/bin/env bash
# =============================================================================
# Impor data dari server Cloudflare (dipasang setup.sh sebagai /usr/local/sbin/juragan-mp-import).
#
#   sudo juragan-mp-import juragan-mp-export-<waktu>.json.gz [--replace]
#
# File dibuat di komputer dev dengan `node scripts/export-cloudflare.mjs` (lihat VPS_DEPLOYMENT.md).
# Langkah: hentikan layanan → backup → impor (dibangun di folder sementara, data lama dipindah ke
# pre-import-<waktu>/ bila --replace) → start → cek /api/health. Bila impor gagal, data lama tidak
# tersentuh dan layanan dinyalakan lagi.
# =============================================================================
set -Eeuo pipefail

APP=juragan-mp
APP_USER=juragan-mp
APP_DIR=/opt/juragan-mp
ENV_FILE=/etc/juragan-mp/env

die() { printf '\033[1;31m[gagal]\033[0m %s\n' "$*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || die "jalankan sebagai root (sudo)"
FILE="${1:-}"
[[ -n "$FILE" && -f "$FILE" ]] || die "pemakaian: juragan-mp-import <juragan-mp-export-*.json.gz> [--replace]"
REPLACE=()
[[ "${2:-}" == "--replace" ]] && REPLACE=(--replace)
[[ -f "$APP_DIR/current/import.mjs" ]] || die "rilis terpasang belum memuat import.mjs — pasang rilis terbaru dulu (juragan-mp-install)"
DATA_DIR="$(grep -E '^DATA_DIR=' "$ENV_FILE" | tail -1 | cut -d= -f2- | tr -d '"')"
PORT="$(grep -E '^PORT=' "$ENV_FILE" | tail -1 | cut -d= -f2 | tr -d '"')"
[[ -n "$DATA_DIR" && -d "$DATA_DIR" ]] || die "DATA_DIR di $ENV_FILE tidak valid"

# File ekspor berisi data pribadi: salinan sementara hanya bisa dibaca user aplikasi.
tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT
cp "$FILE" "$tmp"
chown "$APP_USER":"$APP_USER" "$tmp"
chmod 0600 "$tmp"

was_active=0
systemctl is-active --quiet "$APP" && was_active=1
systemctl stop "$APP" || true

/usr/local/sbin/juragan-mp-backup

status=0
runuser -u "$APP_USER" -- env DATA_DIR="$DATA_DIR" /usr/bin/node "$APP_DIR/current/import.mjs" "$tmp" "${REPLACE[@]}" || status=$?

if [[ $status -ne 0 ]]; then
  [[ $was_active -eq 1 ]] && systemctl start "$APP"
  die "impor gagal (data lama tidak diubah)"
fi

systemctl start "$APP"
for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then
    echo "layanan sehat setelah impor"
    echo "hapus file ekspor setelah yakin: rm '$FILE'"
    exit 0
  fi
  sleep 1
done
journalctl -u "$APP" -n 30 --no-pager || true
die "layanan tidak sehat setelah impor — data lama ada di $DATA_DIR/pre-import-*/ dan di backup"
