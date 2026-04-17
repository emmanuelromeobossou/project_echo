#!/usr/bin/env bash
# Echo backend — installation one-shot sur un VPS Debian/Ubuntu.
# Usage (en root ou avec sudo) :
#   chmod +x install.sh && sudo ./install.sh
#
# Hypothèses :
#   - Debian 12 / Ubuntu 22.04+
#   - NGINX déjà installé et qui tourne
#   - Tu remplaces DOMAIN et le chemin de REPO ci-dessous avant de lancer
#
# Ce script :
#   1. installe Node 20, PostgreSQL, Redis, PM2, certbot
#   2. crée l'utilisateur système `echo` + les répertoires
#   3. clone le repo et installe les deps
#   4. initialise la DB (user + migration SQL)
#   5. configure PM2 en service systemd pour démarrer au boot
#   6. active NGINX + certbot pour le domaine
set -euo pipefail

# --- À personnaliser ---
DOMAIN="echo.example.com"
REPO_URL="https://github.com/<toi>/projet_echo.git"
APP_USER="echo"
APP_DIR="/opt/echo"
APP_BRANCH="main"
EMAIL_CERTBOT="toi@example.com"
# -----------------------

if [[ $EUID -ne 0 ]]; then
  echo "Ce script doit tourner en root (sudo ./install.sh)" >&2
  exit 1
fi

echo "==> 1/7 Paquets système"
apt-get update
apt-get install -y curl ca-certificates gnupg git ufw

echo "==> 2/7 Node.js 20 (NodeSource)"
if ! command -v node >/dev/null || [[ "$(node -v | cut -c2-3)" -lt 20 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi

echo "==> 3/7 PostgreSQL + Redis + certbot"
apt-get install -y postgresql postgresql-contrib redis-server certbot python3-certbot-nginx
systemctl enable --now postgresql redis-server

echo "==> 4/7 Utilisateur système + répertoires"
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$APP_DIR" /var/log/echo
chown -R "$APP_USER:$APP_USER" "$APP_DIR" /var/log/echo

echo "==> 5/7 Clone + install deps"
if [[ ! -d "$APP_DIR/.git" ]]; then
  sudo -u "$APP_USER" git clone --branch "$APP_BRANCH" "$REPO_URL" "$APP_DIR"
fi
cd "$APP_DIR/backend"
sudo -u "$APP_USER" npm ci --omit=dev

if [[ ! -f "$APP_DIR/backend/.env" ]]; then
  sudo -u "$APP_USER" cp "$APP_DIR/backend/.env.example" "$APP_DIR/backend/.env"
  # Génère un JWT_SECRET solide
  JWT=$(openssl rand -hex 48)
  sed -i "s|JWT_SECRET=.*|JWT_SECRET=$JWT|" "$APP_DIR/backend/.env"
  chmod 600 "$APP_DIR/backend/.env"
  echo "   -> .env créé. Édite-le maintenant (DATABASE_URL, S3, ALLOWED_ORIGINS) puis relance ce script."
fi

echo "==> 6/7 Base PostgreSQL"
DB_USER="echo"
DB_NAME="echo"
DB_PASS="$(openssl rand -hex 24)"
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" | grep -q 1; then
  sudo -u postgres psql <<SQL
CREATE USER $DB_USER WITH PASSWORD '$DB_PASS';
CREATE DATABASE $DB_NAME OWNER $DB_USER;
SQL
  echo "   -> DB user='$DB_USER' password='$DB_PASS'"
  echo "   -> Mets DATABASE_URL=postgres://$DB_USER:$DB_PASS@127.0.0.1:5432/$DB_NAME dans $APP_DIR/backend/.env"
fi
sudo -u "$APP_USER" bash -c "cd $APP_DIR/backend && npm run migrate" || true

echo "==> 7/7 PM2 + NGINX + TLS"
npm install -g pm2
sudo -u "$APP_USER" bash -c "cd $APP_DIR/backend && pm2 start ecosystem.config.js"
sudo -u "$APP_USER" pm2 save
# Génère et installe l'unité systemd pour PM2 (reboot-proof)
env PATH=$PATH:/usr/bin pm2 startup systemd -u "$APP_USER" --hp "$APP_DIR"

# NGINX vhost
if [[ ! -f /etc/nginx/sites-available/echo ]]; then
  install -m 644 "$APP_DIR/backend/deploy/nginx-echo.conf" /etc/nginx/sites-available/echo
  sed -i "s/echo.example.com/$DOMAIN/g" /etc/nginx/sites-available/echo
  ln -sf /etc/nginx/sites-available/echo /etc/nginx/sites-enabled/echo
fi
nginx -t && systemctl reload nginx

# Certbot (non-interactif)
if [[ ! -d /etc/letsencrypt/live/$DOMAIN ]]; then
  certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "$EMAIL_CERTBOT" --redirect
fi

# Pare-feu : ouvre 22/80/443, ferme 3000 direct
ufw allow OpenSSH || true
ufw allow 'Nginx Full' || true
ufw --force enable || true

echo ""
echo "==================================================="
echo " Echo backend déployé sur https://$DOMAIN"
echo " Logs   : pm2 logs echo-backend"
echo " Status : pm2 status"
echo " Reload : cd $APP_DIR && bash backend/deploy/deploy.sh"
echo "==================================================="
