#!/usr/bin/env bash
# =============================================================================
# Setup VPS Ubuntu 24.04 untuk server Multiplayer Juragan Angkringan (Node.js + SQLite).
#
# Aman dijalankan ulang (idempoten): dipakai untuk VPS baru maupun untuk memperbarui konfigurasi.
#
#   sudo bash setup.sh --domain mp.contoh.id --email admin@contoh.id [opsi]
#
# Opsi:
#   --domain D          domain publik (A/AAAA harus sudah mengarah ke VPS ini)          [wajib]
#   --email E           email Let's Encrypt (pemberitahuan sertifikat)                  [wajib]
#   --release FILE      pasang rilis (tar.gz dari `npm run build:node`) setelah setup
#   --node-major N      versi mayor Node.js (default 24)
#   --app-port P        port aplikasi di 127.0.0.1 (default 8787; hanya untuk env baru)
#   --ssh-port P        port SSH yang dibuka di ufw (default: dibaca dari sshd)
#   --keep-http         biarkan port 80 terbuka permanen (default: 80 hanya dibuka
#                       sementara saat Let's Encrypt menerbitkan/memperpanjang sertifikat)
#   --staging-cert      pakai server uji Let's Encrypt (sertifikat tidak dipercaya browser)
#
# Hasil:
#   - Aplikasi    : systemd `juragan-mp`, user `juragan-mp`, hanya listen 127.0.0.1:<port>
#   - Publik      : Nginx 443/tcp (TLS, wss). Tanpa HTTP/3 (UDP). Port lain ditutup ufw.
#   - Data        : /var/lib/juragan-mp (lobby.sqlite + rooms/*.sqlite)
#   - Konfigurasi : /etc/juragan-mp/env (secret dibuat otomatis, tidak pernah ditimpa)
#   - Backup      : /var/backups/juragan-mp (harian 03:47, simpan 14 hari)
# =============================================================================
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP=juragan-mp
APP_USER=juragan-mp
APP_DIR=/opt/juragan-mp
DATA_DIR=/var/lib/juragan-mp
BACKUP_DIR=/var/backups/juragan-mp
CONF_DIR=/etc/juragan-mp
ENV_FILE=$CONF_DIR/env
ACME_ROOT=/var/www/letsencrypt
ADMIN_WEB_DIR=/var/www/juragan-mp-admin

DOMAIN=""
EMAIL=""
RELEASE=""
NODE_MAJOR=24
APP_PORT=8787
SSH_PORTS=""
KEEP_HTTP=0
STAGING_CERT=0

log() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m[peringatan]\033[0m %s\n' "$*" >&2; }
die() { printf '\033[1;31m[gagal]\033[0m %s\n' "$*" >&2; exit 1; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    --domain) DOMAIN="${2:-}"; shift 2 ;;
    --email) EMAIL="${2:-}"; shift 2 ;;
    --release) RELEASE="${2:-}"; shift 2 ;;
    --node-major) NODE_MAJOR="${2:-}"; shift 2 ;;
    --app-port) APP_PORT="${2:-}"; shift 2 ;;
    --ssh-port) SSH_PORTS="${2:-}"; shift 2 ;;
    --keep-http) KEEP_HTTP=1; shift ;;
    --staging-cert) STAGING_CERT=1; shift ;;
    -h|--help) sed -n '2,30p' "$0"; exit 0 ;;
    *) die "opsi tidak dikenal: $1 (lihat --help)" ;;
  esac
done

[[ $EUID -eq 0 ]] || die "jalankan sebagai root (sudo bash setup.sh ...)"
[[ -n "$DOMAIN" ]] || die "--domain wajib diisi"
[[ "$DOMAIN" =~ ^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$ ]] || die "domain tidak valid: $DOMAIN"
[[ -n "$EMAIL" ]] || die "--email wajib diisi"
[[ "$NODE_MAJOR" =~ ^[0-9]+$ ]] || die "--node-major harus angka"
[[ "$APP_PORT" =~ ^[0-9]+$ ]] && (( APP_PORT > 1024 && APP_PORT < 65536 )) || die "--app-port harus 1025–65535"
[[ -z "$RELEASE" || -f "$RELEASE" ]] || die "file rilis tidak ditemukan: $RELEASE"
[[ -z "$RELEASE" ]] || RELEASE="$(readlink -f "$RELEASE")"

# shellcheck disable=SC1091
. /etc/os-release
[[ "${ID:-}" == "ubuntu" ]] || die "skrip ini untuk Ubuntu (terdeteksi: ${ID:-?})"
[[ "${VERSION_ID:-}" == "24.04" ]] || warn "dibuat untuk Ubuntu 24.04, terdeteksi ${VERSION_ID:-?} — lanjut dengan risiko sendiri"

export DEBIAN_FRONTEND=noninteractive

# -----------------------------------------------------------------------------
log "Paket sistem"
apt-get update -q
apt-get install -y -q ca-certificates curl gnupg openssl nginx certbot ufw sqlite3 >/dev/null

# -----------------------------------------------------------------------------
log "Node.js $NODE_MAJOR (NodeSource)"
current_major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if [[ "$current_major" != "$NODE_MAJOR" ]]; then
  install -d -m 0755 /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
  cat > /etc/apt/preferences.d/nodesource <<EOF
Package: nodejs
Pin: origin deb.nodesource.com
Pin-Priority: 600
EOF
  apt-get update -q
  apt-get install -y -q nodejs >/dev/null
fi
echo "node $(node -v)"
[[ "$(node -p 'process.versions.node.split(".")[0]')" == "$NODE_MAJOR" ]] || die "Node.js $NODE_MAJOR gagal dipasang"

# -----------------------------------------------------------------------------
log "User & folder"
if ! id "$APP_USER" >/dev/null 2>&1; then
  useradd --system --home-dir "$DATA_DIR" --no-create-home --shell /usr/sbin/nologin "$APP_USER"
fi
install -d -m 0755 -o root -g root "$APP_DIR" "$APP_DIR/releases"
install -d -m 0750 -o "$APP_USER" -g "$APP_USER" "$DATA_DIR" "$DATA_DIR/rooms"
install -d -m 0700 -o "$APP_USER" -g "$APP_USER" "$BACKUP_DIR"
install -d -m 0755 "$ADMIN_WEB_DIR"
install -d -m 0750 -o root -g "$APP_USER" "$CONF_DIR"
install -d -m 0755 "$ACME_ROOT"

# -----------------------------------------------------------------------------
log "Konfigurasi aplikasi ($ENV_FILE)"
if [[ ! -f "$ENV_FILE" ]]; then
  ticket_secret="$(openssl rand -hex 32)"
  sed -e "s|__TICKET_SECRET__|$ticket_secret|" \
      -e "s|__PORT__|$APP_PORT|" \
      -e "s|__DATA_DIR__|$DATA_DIR|" \
      -e "s|__PUBLIC_URL__|https://$DOMAIN|" \
      "$SCRIPT_DIR/env.example" > "$ENV_FILE"
  echo "dibuat baru (TICKET_SECRET acak). Periksa ADMIN_UIDS / ALLOWED_ORIGINS / SP_BOT_SECRET."
else
  echo "sudah ada — tidak ditimpa"
fi
chown root:"$APP_USER" "$ENV_FILE"
chmod 0640 "$ENV_FILE"
env_get() { grep -E "^$1=" "$ENV_FILE" | tail -1 | cut -d= -f2- | tr -d '"' || true; }
APP_PORT="$(env_get PORT)"
[[ "$APP_PORT" =~ ^[0-9]+$ ]] || die "PORT di $ENV_FILE tidak valid"
[[ "$(env_get HOST)" == "127.0.0.1" || -z "$(env_get HOST)" ]] || die "HOST di $ENV_FILE harus 127.0.0.1"

# -----------------------------------------------------------------------------
log "Firewall (ufw): hanya SSH + 443/tcp"
if [[ -z "$SSH_PORTS" ]]; then
  SSH_PORTS="$(sshd -T 2>/dev/null | awk '$1=="port"{print $2}' | sort -u | tr '\n' ' ')"
  [[ -n "$SSH_PORTS" ]] || SSH_PORTS=22
fi
ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
ufw default deny routed >/dev/null
for p in $SSH_PORTS; do ufw allow "$p/tcp" comment 'SSH' >/dev/null; done
# Aturan lama yang membuka 80 atau UDP 443 (HTTP/3) dihapus; 80 dibuka lagi bila --keep-http.
for rule in '80/tcp' '80' '443/udp' '443' 'Nginx Full' 'Nginx HTTP' 'Nginx QUIC'; do
  ufw delete allow "$rule" >/dev/null 2>&1 || true
done
ufw allow 443/tcp comment 'HTTPS Nginx (wss)' >/dev/null
if [[ $KEEP_HTTP -eq 1 ]]; then ufw allow 80/tcp comment 'HTTP (ACME + redirect)' >/dev/null; fi
ufw --force enable >/dev/null
ufw status verbose
extra="$(ufw status | awk 'NR>4 && $0 !~ /^$/' | grep -vE "^($(echo "$SSH_PORTS" | xargs | tr ' ' '|'))/tcp|^443/tcp|^80/tcp" || true)"
[[ -z "$extra" ]] || warn "ada aturan ufw lain yang membuka port (bukan dari skrip ini):"$'\n'"$extra"

# -----------------------------------------------------------------------------
log "Nginx"
rm -f /etc/nginx/sites-enabled/default
cat > /etc/nginx/conf.d/juragan-mp-http.conf <<'EOF'
# Dibuat oleh setup.sh (juragan-mp). Konteks http.
server_tokens off;
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      '';
}
# Log tanpa query string: URL WebSocket membawa tiket masuk room (?ticket=...).
log_format juragan_mp '$remote_addr [$time_local] "$request_method $uri $server_protocol" $status $body_bytes_sent $request_time "$http_user_agent"';
EOF

CERT_DIR=/etc/letsencrypt/live/$DOMAIN
SITE=/etc/nginx/sites-available/$APP

write_http_only_site() {
  cat > "$SITE" <<EOF
# Dibuat oleh setup.sh (juragan-mp) — sementara, sebelum sertifikat ada.
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;
    location /.well-known/acme-challenge/ { root $ACME_ROOT; }
    location / { return 404; }
}
EOF
}

write_full_site() {
  cat > "$SITE" <<EOF
# Dibuat oleh setup.sh (juragan-mp). Jalankan ulang setup.sh untuk mengubah; edit manual akan ditimpa.
upstream juragan_mp {
    server 127.0.0.1:$APP_PORT;
    keepalive 16;
}

# Port 80: hanya tantangan ACME + alihkan ke HTTPS. Diblokir ufw kecuali saat sertifikat diperpanjang
# (atau bila setup dijalankan dengan --keep-http).
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;
    access_log off;
    location /.well-known/acme-challenge/ { root $ACME_ROOT; }
    location / { return 301 https://\$host\$request_uri; }
}

# 443/tcp saja (tanpa "quic"/HTTP/3 → tidak ada UDP).
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name $DOMAIN;

    ssl_certificate     $CERT_DIR/fullchain.pem;
    ssl_certificate_key $CERT_DIR/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:juragan_mp_ssl:10m;
    ssl_session_timeout 1d;
    ssl_session_tickets off;

    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options nosniff always;

    access_log /var/log/nginx/juragan-mp.access.log juragan_mp;
    error_log  /var/log/nginx/juragan-mp.error.log warn;

    client_max_body_size 64k;

    location /api/ {
        proxy_pass http://juragan_mp;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Real-IP \$remote_addr;
        # WebSocket (wss://domain/api/rooms/<id>/ws)
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection \$connection_upgrade;
        # Klien mengirim heartbeat tiap 25 detik; koneksi diam > 2 menit dianggap mati.
        proxy_read_timeout 120s;
        proxy_send_timeout 120s;
    }

    # Panel Admin Multiplayer (file statis dari npm run mp:admin:build). Hak admin tetap diperiksa server
    # lewat ADMIN_UIDS; halaman ini sendiri tidak berisi data.
    location = /admin { return 301 /admin/; }
    location /admin/ {
        alias $ADMIN_WEB_DIR/;
        index index.html;
        add_header Cache-Control "no-cache" always;
        add_header Strict-Transport-Security "max-age=31536000" always;
        add_header X-Content-Type-Options nosniff always;
        add_header X-Frame-Options DENY always;
        add_header Referrer-Policy same-origin always;
        location /admin/assets/ {
            add_header Cache-Control "public, max-age=31536000, immutable" always;
            add_header Strict-Transport-Security "max-age=31536000" always;
            add_header X-Content-Type-Options nosniff always;
        }
    }

    location / { return 404; }
}
EOF
}

if [[ -f "$CERT_DIR/fullchain.pem" ]]; then write_full_site; else write_http_only_site; fi
ln -sfn "$SITE" /etc/nginx/sites-enabled/$APP
nginx -t
systemctl enable --now nginx >/dev/null
systemctl reload nginx

# -----------------------------------------------------------------------------
log "Sertifikat Let's Encrypt ($DOMAIN)"
resolved="$(getent ahosts "$DOMAIN" | awk '{print $1}' | sort -u | tr '\n' ' ' || true)"
echo "DNS $DOMAIN → ${resolved:-(tidak ter-resolve)}"
[[ -n "$resolved" ]] || die "domain belum mengarah ke mana pun; atur DNS A/AAAA ke VPS ini dulu"

# Hook perpanjangan: buka 80 sementara (bila tidak --keep-http), reload Nginx setelah sertifikat baru.
install -d /etc/letsencrypt/renewal-hooks/pre /etc/letsencrypt/renewal-hooks/post /etc/letsencrypt/renewal-hooks/deploy
if [[ $KEEP_HTTP -eq 1 ]]; then
  rm -f /etc/letsencrypt/renewal-hooks/pre/juragan-mp-open-80.sh /etc/letsencrypt/renewal-hooks/post/juragan-mp-close-80.sh
else
  cat > /etc/letsencrypt/renewal-hooks/pre/juragan-mp-open-80.sh <<'EOF'
#!/bin/sh
# juragan-mp: buka port 80 hanya selama certbot memperpanjang sertifikat (tantangan HTTP-01).
ufw allow 80/tcp comment 'ACME sementara' >/dev/null
EOF
  cat > /etc/letsencrypt/renewal-hooks/post/juragan-mp-close-80.sh <<'EOF'
#!/bin/sh
# juragan-mp: tutup lagi port 80 setelah certbot selesai.
ufw delete allow 80/tcp >/dev/null 2>&1 || true
EOF
  chmod 0755 /etc/letsencrypt/renewal-hooks/pre/juragan-mp-open-80.sh /etc/letsencrypt/renewal-hooks/post/juragan-mp-close-80.sh
fi
cat > /etc/letsencrypt/renewal-hooks/deploy/juragan-mp-reload-nginx.sh <<'EOF'
#!/bin/sh
systemctl reload nginx
EOF
chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/juragan-mp-reload-nginx.sh

if [[ ! -f "$CERT_DIR/fullchain.pem" ]]; then
  close_80() { [[ $KEEP_HTTP -eq 1 ]] || ufw delete allow 80/tcp >/dev/null 2>&1 || true; }
  trap close_80 EXIT
  ufw allow 80/tcp comment 'ACME sementara' >/dev/null
  staging=()
  [[ $STAGING_CERT -eq 1 ]] && staging=(--test-cert)
  certbot certonly --webroot -w "$ACME_ROOT" -d "$DOMAIN" \
    --email "$EMAIL" --agree-tos --no-eff-email --non-interactive --keep-until-expiring "${staging[@]}"
  close_80
  trap - EXIT
  write_full_site
  nginx -t
  systemctl reload nginx
else
  echo "sertifikat sudah ada (diperpanjang otomatis oleh certbot.timer)"
fi
systemctl enable --now certbot.timer >/dev/null 2>&1 || warn "certbot.timer tidak ditemukan; pastikan perpanjangan otomatis berjalan"

# -----------------------------------------------------------------------------
log "Skrip bantu (install rilis, backup, impor)"
install -m 0755 "$SCRIPT_DIR/install-release.sh" /usr/local/sbin/juragan-mp-install
install -m 0755 "$SCRIPT_DIR/backup.sh" /usr/local/sbin/juragan-mp-backup
install -m 0755 "$SCRIPT_DIR/import.sh" /usr/local/sbin/juragan-mp-import

# -----------------------------------------------------------------------------
log "systemd"
cat > /etc/systemd/system/$APP.service <<EOF
# Dibuat oleh setup.sh (juragan-mp).
[Unit]
Description=Juragan Angkringan Multiplayer (Node.js + SQLite)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$APP_USER
Group=$APP_USER
EnvironmentFile=$ENV_FILE
Environment=NODE_ENV=production
WorkingDirectory=$APP_DIR/current
ExecStart=/usr/bin/node --enable-source-maps $APP_DIR/current/server.mjs
Restart=on-failure
RestartSec=3
# SIGTERM → server menutup WebSocket (pemain otomatis menyambung ulang) & database dengan rapi.
KillSignal=SIGTERM
TimeoutStopSec=20
LimitNOFILE=65536
UMask=0027

# Hanya boleh bind TCP di port aplikasi (tidak bisa membuka port lain atau UDP).
SocketBindAllow=tcp:$APP_PORT
SocketBindDeny=any
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX

# Pengerasan
NoNewPrivileges=yes
CapabilityBoundingSet=
AmbientCapabilities=
ProtectSystem=strict
ReadWritePaths=$DATA_DIR
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectKernelLogs=yes
ProtectControlGroups=yes
ProtectClock=yes
ProtectHostname=yes
RestrictSUIDSGID=yes
RestrictRealtime=yes
RestrictNamespaces=yes
LockPersonality=yes
SystemCallArchitectures=native

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/$APP-backup.service <<EOF
# Dibuat oleh setup.sh (juragan-mp).
[Unit]
Description=Backup database Juragan Angkringan Multiplayer

[Service]
Type=oneshot
User=$APP_USER
Group=$APP_USER
ExecStart=/usr/local/sbin/juragan-mp-backup
EOF

cat > /etc/systemd/system/$APP-backup.timer <<EOF
# Dibuat oleh setup.sh (juragan-mp).
[Unit]
Description=Backup harian database Juragan Angkringan Multiplayer

[Timer]
OnCalendar=*-*-* 03:47:00
RandomizedDelaySec=5min
Persistent=true

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable $APP.service >/dev/null
systemctl enable --now $APP-backup.timer >/dev/null

# -----------------------------------------------------------------------------
if [[ -n "$RELEASE" ]]; then
  log "Pasang rilis"
  /usr/local/sbin/juragan-mp-install "$RELEASE"
elif [[ -e "$APP_DIR/current/server.mjs" ]]; then
  log "Mulai ulang aplikasi"
  systemctl restart $APP
else
  warn "belum ada rilis. Build di komputer dev (npm run build:node), salin tar.gz ke VPS, lalu: sudo juragan-mp-install <file.tar.gz>"
fi

# -----------------------------------------------------------------------------
log "Pemeriksaan akhir"
if systemctl is-active --quiet $APP; then
  ok=0
  for _ in $(seq 1 15); do
    if curl -fsS "http://127.0.0.1:$APP_PORT/api/health" >/dev/null 2>&1; then ok=1; break; fi
    sleep 1
  done
  [[ $ok -eq 1 ]] && echo "aplikasi sehat di 127.0.0.1:$APP_PORT" || warn "aplikasi aktif tetapi /api/health belum menjawab (journalctl -u $APP)"
  if curl -fsS --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/api/health" >/dev/null 2>&1; then
    echo "Nginx → aplikasi OK: https://$DOMAIN/api/health"
  else
    warn "https://$DOMAIN/api/health belum OK lewat Nginx (sertifikat uji? cek /var/log/nginx/juragan-mp.error.log)"
  fi
fi

echo
echo "Soket yang mendengarkan (selain loopback):"
ss -H -tulpn | awk '$5 !~ /^(127\.|\[::1\]|::1)/' || true
public_udp="$(ss -H -ulpn | awk '$4 !~ /^(127\.|\[::1\]|::1)/' | grep -E 'node|nginx' || true)"
[[ -z "$public_udp" ]] || warn "ada soket UDP publik milik node/nginx:"$'\n'"$public_udp"
public_node="$(ss -H -tlpn | grep '"node"' | awk '$4 !~ /^(127\.0\.0\.1|\[::1\]):/' || true)"
[[ -z "$public_node" ]] || die "node mendengarkan di alamat publik:"$'\n'"$public_node"

log "Selesai"
cat <<EOF
  API publik : https://$DOMAIN/api/health
  WebSocket  : wss://$DOMAIN/api/rooms/<id>/ws
  Konfigurasi: $ENV_FILE   (ubah → sudo systemctl restart $APP)
  Log        : journalctl -u $APP -f
  Rilis baru : sudo juragan-mp-install <juragan-mp-*.tar.gz>
  Backup     : $BACKUP_DIR (harian), manual: sudo -u $APP_USER juragan-mp-backup
  Impor data : sudo juragan-mp-import <juragan-mp-export-*.json.gz> [--replace]
EOF
