#!/usr/bin/env bash
# =============================================================================
# Backup database server Multiplayer (dipasang sebagai /usr/local/sbin/juragan-mp-backup).
# Dijalankan harian oleh juragan-mp-backup.timer dan sebelum setiap rilis baru.
#
# Memakai `sqlite3 .backup` (aman saat aplikasi berjalan, hasil konsisten). Berjalan sebagai user
# aplikasi agar file -wal/-shm tidak pernah dibuat milik root.
#
#   sudo -u juragan-mp juragan-mp-backup        # manual
#   KEEP_DAYS=30 juragan-mp-backup               # simpan lebih lama
#
# Pulihkan: hentikan layanan, ekstrak arsip, salin *.sqlite ke /var/lib/juragan-mp (hapus -wal/-shm lama),
# chown juragan-mp, lalu start lagi. Lihat docs/multiplayer/VPS_DEPLOYMENT.md.
# =============================================================================
set -Eeuo pipefail

APP_USER=juragan-mp
DATA_DIR=${DATA_DIR:-/var/lib/juragan-mp}
DEST=${BACKUP_DIR:-/var/backups/juragan-mp}
KEEP_DAYS=${KEEP_DAYS:-14}

if [[ $EUID -eq 0 ]]; then exec runuser -u "$APP_USER" -- "$0" "$@"; fi
# Folder kerja pemanggil (mis. /root) bisa tidak terbaca user aplikasi; find/tar gagal karenanya.
cd /

[[ -f "$DATA_DIR/lobby.sqlite" ]] || { echo "belum ada database di $DATA_DIR — lewati"; exit 0; }

stamp="$(date -u +%Y%m%d-%H%M%S)"
tmp="$(mktemp -d "$DEST/.tmp-$stamp-XXXX")"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/rooms"

count=0
for f in "$DATA_DIR/lobby.sqlite" "$DATA_DIR"/rooms/*.sqlite; do
  [[ -f "$f" ]] || continue
  rel="${f#"$DATA_DIR"/}"
  sqlite3 "$f" ".timeout 10000" ".backup '$tmp/$rel'"
  count=$((count + 1))
done

out="$DEST/juragan-mp-$stamp.tar.gz"
tar -czf "$out.part" -C "$tmp" .
mv "$out.part" "$out"
find "$DEST" -maxdepth 1 -name 'juragan-mp-*.tar.gz' -mtime +"$KEEP_DAYS" -delete
echo "backup: $out ($count database, $(du -h "$out" | cut -f1))"
