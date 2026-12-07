#!/usr/bin/env bash
# =============================================================================
# Pasang rilis server Multiplayer di VPS (dipasang setup.sh sebagai /usr/local/sbin/juragan-mp-install).
#
#   sudo juragan-mp-install juragan-mp-<versi>.tar.gz
#
# Langkah: ekstrak ke /opt/juragan-mp/releases/<waktu> → cek binary SQLite → backup database →
# alihkan symlink "current" → restart → cek /api/health. Bila tidak sehat dalam 30 detik, kembali
# otomatis ke rilis sebelumnya. Lima rilis terakhir disimpan.
# =============================================================================
set -Eeuo pipefail

APP=juragan-mp
APP_USER=juragan-mp
APP_DIR=/opt/juragan-mp
ENV_FILE=/etc/juragan-mp/env
KEEP_RELEASES=5

die() { printf '\033[1;31m[gagal]\033[0m %s\n' "$*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || die "jalankan sebagai root (sudo)"
TARBALL="${1:-}"
[[ -n "$TARBALL" && -f "$TARBALL" ]] || die "pemakaian: juragan-mp-install <juragan-mp-*.tar.gz>"
[[ -f "$ENV_FILE" ]] || die "$ENV_FILE belum ada — jalankan setup.sh dulu"
PORT="$(grep -E '^PORT=' "$ENV_FILE" | tail -1 | cut -d= -f2 | tr -d '"')"
[[ "$PORT" =~ ^[0-9]+$ ]] || die "PORT di $ENV_FILE tidak valid"

REL="$APP_DIR/releases/$(date -u +%Y%m%d-%H%M%S)"
mkdir -p "$REL"
tar -xzf "$TARBALL" -C "$REL" --strip-components=1 --no-same-owner
[[ -f "$REL/server.mjs" && -d "$REL/migrations" ]] || { rm -rf "$REL"; die "isi arsip tidak dikenal (harus hasil npm run build:node)"; }
chown -R root:root "$REL"
chmod -R u=rwX,go=rX "$REL"
echo "rilis: $(grep -E '^version=' "$REL/RELEASE" 2>/dev/null | cut -d= -f2 || echo '?') → $REL"

# Binary better-sqlite3 cocok dengan OS/arsitektur ini?
(cd "$REL" && node -e "const D=require('better-sqlite3'); new D(':memory:').close()") || { rm -rf "$REL"; die "better-sqlite3 tidak bisa dimuat di $(uname -m)"; }

# Backup sebelum versi baru menjalankan migrasi database.
if [[ -e "$APP_DIR/current" ]]; then
  runuser -u "$APP_USER" -- /usr/local/sbin/juragan-mp-backup || die "backup gagal — rilis tidak dipasang"
fi

PREV="$(readlink -f "$APP_DIR/current" 2>/dev/null || true)"
ln -sfn "$REL" "$APP_DIR/current.new"
mv -Tf "$APP_DIR/current.new" "$APP_DIR/current"
systemctl restart "$APP"

healthy() {
  for _ in $(seq 1 30); do
    if curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then return 0; fi
    sleep 1
  done
  return 1
}

if healthy; then
  echo "sehat: $(curl -fsS "http://127.0.0.1:$PORT/api/health")"
else
  journalctl -u "$APP" -n 30 --no-pager || true
  if [[ -n "$PREV" && -d "$PREV" && "$PREV" != "$REL" ]]; then
    echo "tidak sehat → kembali ke $PREV"
    ln -sfn "$PREV" "$APP_DIR/current.new"
    mv -Tf "$APP_DIR/current.new" "$APP_DIR/current"
    systemctl restart "$APP"
    healthy && echo "rilis lama berjalan lagi" || echo "rilis lama juga tidak sehat — cek journalctl -u $APP"
  fi
  die "rilis baru tidak sehat"
fi

# Simpan beberapa rilis terakhir saja (yang aktif tidak pernah dihapus).
current="$(readlink -f "$APP_DIR/current")"
mapfile -t old < <(ls -1dt "$APP_DIR"/releases/*/ 2>/dev/null | sed 's:/$::' | tail -n +$((KEEP_RELEASES + 1)))
for d in "${old[@]}"; do [[ "$d" == "$current" ]] || rm -rf "$d"; done
