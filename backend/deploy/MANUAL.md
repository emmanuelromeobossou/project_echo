# Déploiement manuel Echo backend — sans nom de domaine

Guide pas-à-pas pour faire tourner le backend Echo sur un VPS, **en HTTPS**, sans avoir besoin d'acheter un nom de domaine, grâce au resolver DNS magique gratuit [**nip.io**](https://nip.io). Le flow couvre aussi le cas où un **autre service tourne déjà sur le port 80** du VPS (Nginx multi-sites).

Quand tu auras un vrai domaine, il suffira de rejouer 3 commandes (section finale) pour basculer.

---

## Sommaire

1. [Prérequis](#1-prérequis)
2. [Préparer le serveur](#2-préparer-le-serveur)
3. [Créer l'utilisateur applicatif](#3-créer-lutilisateur-applicatif)
4. [Installer Node.js 20](#4-installer-nodejs-20)
5. [Installer PostgreSQL](#5-installer-postgresql)
6. [Installer Redis](#6-installer-redis)
7. [Installer MinIO (stockage S3 local)](#7-installer-minio-stockage-s3-local)
8. [Installer PM2](#8-installer-pm2)
9. [Installer Nginx](#9-installer-nginx)
10. [Cloner le projet](#10-cloner-le-projet)
11. [Configurer `.env`](#11-configurer-env)
12. [Migrations DB](#12-migrations-db)
13. [Lancer avec PM2](#13-lancer-avec-pm2)
14. [Reverse proxy Nginx (via nip.io)](#14-reverse-proxy-nginx-via-nipio)
15. [Pare-feu UFW](#15-pare-feu-ufw)
16. [HTTPS avec Let's Encrypt](#16-https-avec-lets-encrypt)
17. [Tester](#17-tester)
18. [Configurer les clients](#18-configurer-les-clients)
19. [SMTP Gmail (authentification par code email)](#19-smtp-gmail-authentification-par-code-email)
20. [Créer les clés Google OAuth (optionnel)](#20-créer-les-clés-google-oauth-optionnel)
21. [Plus tard : basculer sur un vrai domaine](#21-plus-tard--basculer-sur-un-vrai-domaine)
22. [Commandes utiles](#22-commandes-utiles)

---

## 1. Prérequis

- VPS **Debian 12** ou **Ubuntu 22.04+**, au moins **1 vCPU / 2 GB RAM / 20 GB SSD**
- Accès **root** ou un utilisateur avec `sudo`
- IP publique fixe (la plupart des VPS en ont une par défaut)
- Ton repo accessible via **SSH deploy key** (voir [README.md](README.md))

Dans ce guide on suppose que l'IP publique de ton VPS est `45.137.150.136`. **Remplace-la partout** par la tienne.

Le hostname public sera donc : **`45-137-150-136.nip.io`** (remplace les points de l'IP par des tirets, ajoute `.nip.io`).

---

## 2. Préparer le serveur

Connecte-toi :

```bash
ssh root@45.137.150.136
```

Mets à jour :

```bash
apt update && apt upgrade -y
apt install -y curl wget git build-essential ufw
```

Fixe le fuseau horaire (optionnel, pratique pour les logs) :

```bash
timedatectl set-timezone Europe/Paris
```

---

## 3. Créer l'utilisateur applicatif

On isole le backend dans un utilisateur système dédié `echo` (ne fais jamais tourner une app en `root`).

```bash
useradd --system --create-home --home /opt/echo --shell /bin/bash echo
mkdir -p /opt/echo/.ssh
chown echo:echo /opt/echo/.ssh
chmod 700 /opt/echo/.ssh
```

### Deploy key SSH (repo privé)

```bash
sudo -u echo ssh-keygen -t ed25519 -C "echo-vps-deploy" \
  -f /opt/echo/.ssh/id_ed25519 -N ""

sudo -u echo bash -c 'ssh-keyscan github.com >> /opt/echo/.ssh/known_hosts'

cat /opt/echo/.ssh/id_ed25519.pub
```

Colle la sortie (**toute la ligne**, du `ssh-ed25519` au commentaire final) sur GitHub :
`https://github.com/<toi>/project_echo/settings/keys/new` → Title `VPS prod` → **Allow write access** décoché.

Vérifie :

```bash
sudo -u echo ssh -T git@github.com
# Hi <toi>/project_echo! You've successfully authenticated...
```

---

## 4. Installer Node.js 20

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

node -v      # v20.x
npm -v
```

---

## 5. Installer PostgreSQL

```bash
apt install -y postgresql postgresql-contrib
systemctl enable --now postgresql
```

Crée l'utilisateur DB et la base (génère un password fort et **note-le**) :

```bash
PG_PASS=$(openssl rand -hex 16)
echo "Postgres echo password : $PG_PASS"

sudo -u postgres psql <<EOF
CREATE USER echo WITH PASSWORD '$PG_PASS';
CREATE DATABASE echo OWNER echo;
GRANT ALL PRIVILEGES ON DATABASE echo TO echo;
EOF
```

Postgres écoute par défaut sur `127.0.0.1:5432` — ne touche pas.

---

## 6. Installer Redis

```bash
apt install -y redis-server
systemctl enable --now redis-server
redis-cli ping    # PONG
```

Par défaut Redis écoute sur `127.0.0.1:6379`.

---

## 7. Installer MinIO (stockage S3 local)

Serveur compatible S3 pour les uploads (images du presse-papiers).

```bash
# utilisateur + dossiers
useradd --system --home /var/lib/minio --shell /usr/sbin/nologin minio-user 2>/dev/null || true
mkdir -p /var/lib/minio
chown -R minio-user:minio-user /var/lib/minio

# binaire
wget -O /usr/local/bin/minio https://dl.min.io/server/minio/release/linux-amd64/minio
chmod +x /usr/local/bin/minio
```

Génère un password puis crée le service :

```bash
MINIO_PASS=$(openssl rand -hex 16)
echo "MinIO password : $MINIO_PASS"

cat > /etc/systemd/system/minio.service <<EOF
[Unit]
Description=MinIO
After=network-online.target
Wants=network-online.target

[Service]
User=minio-user
Group=minio-user
Environment=MINIO_ROOT_USER=echoadmin
Environment=MINIO_ROOT_PASSWORD=$MINIO_PASS
ExecStart=/usr/local/bin/minio server /var/lib/minio --address 127.0.0.1:9000 --console-address 127.0.0.1:9001
Restart=always
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now minio
systemctl status minio --no-pager | head -10
```

Installe le client `mc` (⚠️ **pas** `apt install mc` — c'est Midnight Commander) et crée le bucket :

```bash
wget -O /usr/local/bin/mc https://dl.min.io/client/mc/release/linux-amd64/mc
chmod +x /usr/local/bin/mc

mc alias set local http://127.0.0.1:9000 echoadmin $MINIO_PASS
mc mb --ignore-existing local/echo
mc anonymous set download local/echo
mc ls local    # doit afficher : echo/
```

> Les blobs sont **déjà chiffrés E2E côté client** avant upload — `anonymous download` sur le bucket ne pose pas de problème de confidentialité.

Si `mc` râle avec `/usr/bin/mc: No such file or directory`, c'est le cache bash d'un ancien paquet :

```bash
hash -r
```

---

## 8. Installer PM2

```bash
npm install -g pm2
```

---

## 9. Installer Nginx

```bash
apt install -y nginx
systemctl enable --now nginx
```

---

## 10. Cloner le projet

```bash
sudo -u echo git clone git@github.com:<toi>/project_echo.git /opt/echo/project_echo

cd /opt/echo/project_echo/backend
sudo -u echo npm ci --omit=dev
```

---

## 11. Configurer `.env`

```bash
sudo -u echo cp /opt/echo/project_echo/backend/.env.example \
                /opt/echo/project_echo/backend/.env
sudo nano /opt/echo/project_echo/backend/.env
```

Génère un secret JWT à part :

```bash
openssl rand -hex 32
```

Remplace le contenu par :

```env
PORT=3000
NODE_ENV=production

# JWT
JWT_SECRET=<colle-le-hex-de-32-octets>
JWT_EXPIRES_IN=7d

# Redis
REDIS_URL=redis://localhost:6379

# PostgreSQL
DATABASE_URL=postgresql://echo:<PG_PASS>@localhost:5432/echo

# MinIO
S3_ENDPOINT=http://127.0.0.1:9000
S3_BUCKET=echo
S3_ACCESS_KEY=echoadmin
S3_SECRET_KEY=<MINIO_PASS>
S3_PUBLIC_URL=https://45-137-150-136.nip.io/blob
S3_REGION=us-east-1

# SMTP Gmail (voir section 19 pour créer un App Password)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=ton-compte@gmail.com
SMTP_PASS=<app-password-16-caractères>
SMTP_FROM="Echo <no-reply@echo.app>"
AUTH_CODE_TTL_MINUTES=10
AUTH_CODE_MAX_ATTEMPTS=5
APP_PUBLIC_URL=https://45-137-150-136.nip.io

# Google OAuth (optionnel — section 20. L'auth principale est l'email + code)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
APPLE_CLIENT_ID=
APPLE_TEAM_ID=

# CORS — ajoute toutes les origines autorisées
ALLOWED_ORIGINS=https://45-137-150-136.nip.io,app://echo,http://localhost:5173
```

Sécurise le fichier (il contient des secrets) :

```bash
chmod 600 /opt/echo/project_echo/backend/.env
chown echo:echo /opt/echo/project_echo/backend/.env
```

---

## 12. Migrations DB

```bash
cd /opt/echo/project_echo/backend
sudo -u echo npm run migrate
```

Vérifie les tables :

```bash
sudo -u postgres psql echo -c '\dt'
```

---

## 13. Lancer avec PM2

```bash
cd /opt/echo/project_echo/backend
sudo -u echo pm2 start ecosystem.config.js
sudo -u echo pm2 save
```

Rends PM2 persistent au reboot (la commande affiche une ligne `sudo env PATH=…` à recopier ensuite) :

```bash
pm2 startup systemd -u echo --hp /opt/echo
```

Vérifie :

```bash
sudo -u echo pm2 status
sudo -u echo pm2 logs echo-backend --lines 30
curl http://127.0.0.1:3000/health      # {"ok":true}
```

---

## 14. Reverse proxy Nginx (via nip.io)

On va utiliser un `server_name` basé sur **nip.io** pour :
- Obtenir un hostname valide sans acheter de domaine
- Cohabiter avec un autre site déjà présent sur le port 80 (chacun son `server_name`)
- Pouvoir passer en HTTPS via Let's Encrypt dans la foulée

Si un **autre vhost** occupe déjà le port 80 avec `default_server`, **ne remets pas** `default_server` sur Echo : le `server_name` suffit à router correctement.

```bash
cat > /etc/nginx/sites-available/echo <<'EOF'
server {
    listen 80;
    listen [::]:80;
    server_name 45-137-150-136.nip.io;

    client_max_body_size 25m;

    # API REST + WebSocket
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;

        # Upgrade WebSocket
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    # Blobs publics (MinIO bucket `echo`)
    location /blob/ {
        proxy_pass http://127.0.0.1:9000/echo/;
        proxy_set_header Host $host;
    }
}
EOF

ln -sf /etc/nginx/sites-available/echo /etc/nginx/sites-enabled/echo
nginx -t
systemctl reload nginx
```

### Vérifications

```bash
# le nom se résout bien vers l'IP
getent hosts 45-137-150-136.nip.io

# pas de conflit avec l'autre vhost
grep -rn "server_name" /etc/nginx/sites-enabled/
grep -rn "listen" /etc/nginx/sites-enabled/

# test HTTP
curl -I http://45-137-150-136.nip.io/health
# 200 ok si PM2 tourne, 502 si Node n'est pas up encore
```

---

## 15. Pare-feu UFW

```bash
ufw allow OpenSSH          # 22
ufw allow 'Nginx Full'     # 80 + 443
ufw --force enable
ufw status verbose
```

**Ne pas** ouvrir 3000, 5432, 6379, 9000, 9001 — tout passe par Nginx.

---

## 16. HTTPS avec Let's Encrypt

```bash
apt install -y certbot python3-certbot-nginx

certbot --nginx \
  -d 45-137-150-136.nip.io \
  --agree-tos \
  --redirect \
  -m toi@exemple.com \
  --non-interactive
```

Certbot :
- Ajoute automatiquement un bloc `listen 443 ssl` à ton vhost
- Configure la redirection HTTP → HTTPS
- Pose un timer systemd pour renouveler tous les 90 jours

Vérifie :

```bash
curl -I https://45-137-150-136.nip.io/health
systemctl list-timers | grep certbot
certbot renew --dry-run
```

---

## 17. Tester

```bash
# Healthcheck REST
curl https://45-137-150-136.nip.io/health

# WebSocket
npm i -g wscat
wscat -c wss://45-137-150-136.nip.io/socket.io/?EIO=4\&transport=websocket
# tu dois voir le handshake "0{...}"
```

---

## 18. Configurer les clients

### Desktop (Electron)

```bash
ECHO_API_URL=https://45-137-150-136.nip.io \
ECHO_WS_URL=https://45-137-150-136.nip.io \
  npm start
```

`ECHO_API_URL` est utilisé par les appels `/api/auth/request-code` et `/api/auth/verify-code` (connexion par code email). `ECHO_WS_URL` pointe le WebSocket (même URL en général).

### Mobile (Flutter)

Les URL backend sont injectées via `--dart-define` (lues par `String.fromEnvironment` dans `mobile/lib/core/auth_service.dart` et `mobile/lib/core/sync_service.dart`). Pour éviter de les retaper à chaque `flutter run`, utilise un fichier JSON partagé avec `--dart-define-from-file` :

```bash
# Première fois : copie le template (git-ignoré)
cd mobile
cp env.example.json env.json
# Édite env.json avec les vraies URLs
```

`mobile/env.json` (git-ignoré) :

```json
{
  "ECHO_API_URL": "https://45-137-150-136.nip.io",
  "ECHO_WS_URL": "https://45-137-150-136.nip.io"
}
```

Ensuite, pour lancer ou builder :

```bash
flutter run --dart-define-from-file=env.json
flutter build apk --dart-define-from-file=env.json
flutter build ios --dart-define-from-file=env.json
```

Tu peux aussi en garder plusieurs pour chaque environnement (`env.local.json`, `env.staging.json`, etc.) et passer celui que tu veux à la commande.

> Comme tu es déjà en HTTPS, **pas besoin** de :
> - `android:usesCleartextTraffic="true"` côté Android
> - Exception `NSAppTransportSecurity` côté iOS
>
> Si tu les avais ajoutées pour le HTTP, retire-les.

---

## 19. SMTP Gmail (authentification par code email)

Echo utilise un **flow passwordless** : l'utilisateur entre son email, reçoit un code à 6 chiffres par email, et se connecte en le saisissant. Le backend a donc besoin d'un serveur SMTP — Gmail fait très bien l'affaire avec un **App Password**.

### A. Activer la validation en 2 étapes

Les App Passwords Google ne sont disponibles **que** pour les comptes qui ont la **2-Step Verification** activée.

1. Ouvre [myaccount.google.com/security](https://myaccount.google.com/security).
2. Section « How you sign in to Google » → **2-Step Verification** → active-la si ce n'est pas déjà fait (il faut un téléphone).

### B. Créer un App Password

1. Va sur [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
   - Si la page refuse, c'est que la 2FA n'est pas active sur ce compte.
2. App name : `Echo backend` → **Create**.
3. Copie le mot de passe **16 caractères** (sans espaces — les espaces affichés sont juste cosmétiques, tu peux les coller ou les retirer, Gmail accepte les deux).
4. Clique sur **Done**. Tu ne pourras plus le revoir — si tu le perds, recrée-en un.

### C. Renseigner le `.env`

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=ton-compte@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
SMTP_FROM="Echo <no-reply@echo.app>"
AUTH_CODE_TTL_MINUTES=10
AUTH_CODE_MAX_ATTEMPTS=5
APP_PUBLIC_URL=https://45-137-150-136.nip.io
```

Notes :
- `SMTP_USER` = ton adresse Gmail (celle qui a la 2FA).
- `SMTP_PASS` = le App Password 16 caractères, **pas** ton mot de passe Google normal.
- `SMTP_SECURE=false` + `SMTP_PORT=587` → STARTTLS (recommandé). Utilise `SMTP_SECURE=true` + `SMTP_PORT=465` si tu préfères SSL direct.
- `SMTP_FROM` : Gmail réécrit souvent l'expéditeur avec ton adresse réelle, mais l'adresse que tu mets ici sert pour le nom affiché (« Echo » dans la boîte de réception).
- `AUTH_CODE_TTL_MINUTES=10` : durée de vie d'un code (entre 5 et 15 min recommandé).
- `AUTH_CODE_MAX_ATTEMPTS=5` : échecs max avant d'invalider le code.

### D. Relancer le backend

```bash
sudo -u echo pm2 restart echo-backend
sudo -u echo pm2 logs echo-backend --lines 50
```

Tu devrais voir :
```
[mail] SMTP transporter ready
```
au démarrage.

### E. Tester l'envoi

```bash
curl -X POST https://45-137-150-136.nip.io/api/auth/request-code \
  -H "Content-Type: application/json" \
  -H "Accept-Language: fr" \
  -d '{"email":"ton-email-de-test@gmail.com"}'
```

Réponse attendue (`200`) :
```json
{ "ok": true, "isNewAccount": true, "ttlMinutes": 10, "message": "…" }
```

Si Gmail refuse (`502 mail_send_failed`) : vérifie que 2FA est activée, que le App Password est correct (pas de reset récent), et que le compte Google n'a pas bloqué l'accès pour activité suspecte (email de Google « Critical security alert » — clique « Yes, it was me »).

### F. Limites Gmail

Gmail gratuit plafonne à ~**500 emails / jour** sortants. Largement assez pour une bêta privée. Pour monter en charge, passe à un service transactionnel dédié (Resend, Mailgun, Amazon SES…) — la config SMTP reste identique, seuls `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` changent.

---

## 20. Créer les clés Google OAuth (optionnel)

> ⚠️ Le flow d'authentification principal d'Echo est désormais **email + code à 6 chiffres** (section 19). Cette section n'est utile que si tu veux, en plus, proposer le sign-in Google comme option.

Voici comment obtenir les identifiants officiels.

### A. Créer un projet Google Cloud

1. Ouvre la [Google Cloud Console](https://console.cloud.google.com/).
2. En haut de la page : **Select a project → New Project**.
3. Name : `Echo` → **Create**.
4. Reste sur ce projet (sélecteur en haut).

### B. Configurer l'écran de consentement OAuth

1. Menu latéral → **APIs & Services → OAuth consent screen**.
2. User Type : **External** → **Create**.
3. Remplis :
   - App name : `Echo`
   - User support email : ton email
   - App logo : upload `logos/echo-mark-512.png` (facultatif mais recommandé)
   - Authorized domains : ajoute `nip.io` (Google accepte)
   - Developer contact : ton email
4. **Save and continue**.
5. **Scopes** → ajoute : `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` → **Update → Save and continue**.
6. **Test users** → ajoute ton email (tant que l'app n'est pas en production Google, seuls les test users peuvent se connecter). **Save and continue**.
7. **Back to dashboard**.

### C. Créer les identifiants OAuth 2.0

Tu vas créer **un client ID par type d'app** : Web (backend), Android, iOS, Desktop.

Menu → **APIs & Services → Credentials → Create Credentials → OAuth client ID**.

#### 1. Client **Web** — pour le backend

- Application type : **Web application**
- Name : `Echo Backend`
- Authorized JavaScript origins :
  ```
  https://45-137-150-136.nip.io
  http://localhost:5173
  ```
- Authorized redirect URIs :
  ```
  https://45-137-150-136.nip.io/api/auth/google/callback
  http://localhost:3000/api/auth/google/callback
  ```
- **Create** → copie **Client ID** et **Client Secret**.

Mets-les dans `/opt/echo/project_echo/backend/.env` :

```env
GOOGLE_CLIENT_ID=XXXX-xxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxx
```

Puis :

```bash
sudo -u echo pm2 restart echo-backend
```

#### 2. Client **Android** — pour l'app Flutter

- Application type : **Android**
- Name : `Echo Android`
- Package name : `io.echo.echo` (celui défini dans `mobile/android/app/build.gradle.kts` → `applicationId`)
- SHA-1 signing certificate fingerprint : obtiens-le avec

  ```bash
  # clé debug (pour dev)
  keytool -list -v -keystore ~/.android/debug.keystore \
    -alias androiddebugkey -storepass android -keypass android \
    | grep SHA1

  # clé release (pour la prod — remplace par le chemin réel)
  keytool -list -v -keystore /chemin/vers/ton-release.keystore \
    -alias <alias> | grep SHA1
  ```
  → ajoute **les deux** SHA-1 (debug + release) en créant deux clients OAuth Android si nécessaire, ou un seul si tu signes uniquement en release.

- **Create** → tu n'as **pas** besoin du client secret côté Android, juste le Client ID (utilisé par `google_sign_in` Flutter).

#### 3. Client **iOS** — pour l'app Flutter

- Application type : **iOS**
- Name : `Echo iOS`
- Bundle ID : celui défini dans `mobile/ios/Runner.xcodeproj` (*General → Bundle Identifier*), ex. `io.echo.echo`.
- **Create** → récupère le Client ID et le **iOS URL scheme reversed** (ex. `com.googleusercontent.apps.123-abc`).

Ajoute-le à `mobile/ios/Runner/Info.plist` :

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>com.googleusercontent.apps.XXX-YYY</string>
    </array>
  </dict>
</array>
```

#### 4. Client **Desktop** — pour l'app Electron

Google ne propose plus de type « Desktop app » direct pour l'OAuth moderne — deux options :

**Option 1 — Flow système (recommandée)** : réutilise le **Client Web** ci-dessus, redirige vers `http://127.0.0.1:<port-local>/oauth/callback` que tu écoutes dans l'app Electron le temps du login.

**Option 2 — Type Desktop app** (legacy) :
- Application type : **Desktop app**
- Name : `Echo Desktop`
- **Create**.
- Client secret n'est pas réellement secret côté desktop (le binaire peut être décompilé) — pas grave pour un flow utilisateur.

### D. Passer l'app en « Production »

Tant que l'OAuth consent screen est en `Testing` :
- Seuls les emails listés en **Test users** peuvent se connecter
- Limite : 100 test users

Pour le rendre public (tous les users Google peuvent se connecter) :

1. **APIs & Services → OAuth consent screen → Publish app**.
2. Google peut demander une **vérification** si tu utilises des scopes sensibles — pour Echo (email + profile basiques) c'est en général automatique.

### E. Rappels

- Le `GOOGLE_CLIENT_SECRET` ne quitte **jamais** le backend. Ne le mets jamais dans un code client (mobile/desktop).
- Chaque fois que tu ajoutes une nouvelle origine/URL publique (prod, staging), reviens dans **Credentials → Edit Web client** et ajoute-la dans **Authorized JavaScript origins** + **Authorized redirect URIs**.
- Les Client IDs mobile/desktop peuvent rester en clair — c'est l'identifiant de l'app, pas un secret.

---

## 21. Plus tard : basculer sur un vrai domaine

Quand tu achètes un domaine (ex. `echo.monsite.com`) et poses un record **A** vers `45.137.150.136` :

```bash
# 1. Mets à jour le server_name
sed -i 's/45-137-150-136.nip.io/echo.monsite.com/g' /etc/nginx/sites-available/echo
nginx -t && systemctl reload nginx

# 2. Réémet le certificat
certbot --nginx -d echo.monsite.com --agree-tos -m toi@exemple.com --redirect --non-interactive

# 3. Retire l'ancien certificat nip.io (optionnel)
certbot delete --cert-name 45-137-150-136.nip.io
```

Puis mets à jour :

- `backend/.env` → `ALLOWED_ORIGINS`, `S3_PUBLIC_URL`, `APP_PUBLIC_URL`
- Clients desktop + mobile → `ECHO_API_URL`, `ECHO_WS_URL`
- Google Cloud Console (si OAuth activé) → **Web client** : ajoute la nouvelle origine + le nouveau redirect URI

Puis `pm2 restart echo-backend`.

---

## 22. Commandes utiles

### Supervision

```bash
sudo -u echo pm2 status
sudo -u echo pm2 logs echo-backend
sudo -u echo pm2 logs echo-backend --err
sudo -u echo pm2 monit
sudo -u echo pm2 restart echo-backend
sudo -u echo pm2 reload echo-backend         # zéro-downtime
```

### Services système

```bash
systemctl status nginx postgresql redis-server minio
systemctl restart nginx
journalctl -u minio -f
```

### DB

```bash
sudo -u postgres psql echo       # shell Postgres
# \dt   lister les tables
# \q    quitter
```

### Redis

```bash
redis-cli
# KEYS *            (dev only)
# FLUSHALL          (dev only)
```

### MinIO

```bash
mc ls local/echo                  # contenu du bucket
mc du local/echo                  # taille
mc admin info local               # infos serveur
```

### Mise à jour du code

```bash
sudo -u echo bash /opt/echo/project_echo/backend/deploy/deploy.sh
```

### Console MinIO (admin)

Tunnel SSH depuis ta machine :

```bash
ssh -L 9001:127.0.0.1:9001 root@45.137.150.136
# puis http://localhost:9001 dans ton navigateur (user: echoadmin)
```

### Purger tout pour repartir de zéro

```bash
sudo -u echo pm2 delete echo-backend
sudo -u postgres psql <<EOF
DROP DATABASE echo;
CREATE DATABASE echo OWNER echo;
EOF
redis-cli FLUSHALL
mc rm --recursive --force local/echo && mc mb local/echo && mc anonymous set download local/echo
cd /opt/echo/project_echo/backend && sudo -u echo npm run migrate
sudo -u echo pm2 start ecosystem.config.js && sudo -u echo pm2 save
```

---

## Récapitulatif — ports et services

| Service | Port | Exposé ? | Géré par |
|---|---|---|---|
| Nginx | 80 + 443 | ✅ public (UFW `Nginx Full`) | systemd |
| Node (Echo) | 3000 | ❌ 127.0.0.1 | PM2 |
| PostgreSQL | 5432 | ❌ 127.0.0.1 | systemd |
| Redis | 6379 | ❌ 127.0.0.1 | systemd |
| MinIO API | 9000 | ❌ 127.0.0.1 (via Nginx `/blob/`) | systemd |
| MinIO Console | 9001 | ❌ 127.0.0.1 (tunnel SSH) | systemd |

---

**Tu as maintenant un backend Echo fonctionnel, en HTTPS, accessible sur `https://45-137-150-136.nip.io`, capable de cohabiter avec d'autres sites sur le même VPS, et avec Google OAuth opérationnel.** Le passage à un vrai domaine plus tard se fait en 3 commandes ([section 20](#20-plus-tard--basculer-sur-un-vrai-domaine)).
