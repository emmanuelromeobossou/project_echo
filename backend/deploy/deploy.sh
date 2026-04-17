#!/usr/bin/env bash
# Redéploiement (après un git push).
# Exécuter en tant qu'utilisateur `echo` : sudo -u echo bash backend/deploy/deploy.sh
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/echo}"

cd "$APP_DIR"
git fetch --all
git reset --hard origin/main

cd "$APP_DIR/backend"
npm ci --omit=dev
npm run migrate || true

pm2 reload echo-backend --update-env
pm2 save

echo "Déploiement OK — $(date)"
