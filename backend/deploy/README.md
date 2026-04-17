# Déploiement VPS — Echo backend

## Prérequis
- VPS Debian 12 / Ubuntu 22.04+ avec un domaine pointé dessus (A/AAAA)
- Accès root (sudo)
- NGINX déjà installé

## Première installation

```bash
# 1. Sur le VPS, récupère ce script
wget https://raw.githubusercontent.com/<toi>/projet_echo/main/backend/deploy/install.sh
# (ou scp depuis ta machine)

# 2. Édite les 4 variables en tête (DOMAIN, REPO_URL, EMAIL_CERTBOT, APP_BRANCH)
nano install.sh

# 3. Lance
chmod +x install.sh
sudo ./install.sh
```

### Repo privé : ajouter un deploy key SSH

Si `REPO_URL` est une URL `git@github.com:…` (repo privé), il faut une clé SSH côté
serveur autorisée par GitHub **avant** de lancer `install.sh`.

```bash
# Sur le VPS, crée l'utilisateur et son dossier .ssh d'abord si besoin
sudo useradd --system --home /opt/echo --shell /bin/bash echo 2>/dev/null || true
sudo mkdir -p /opt/echo/.ssh && sudo chown echo:echo /opt/echo/.ssh && sudo chmod 700 /opt/echo/.ssh

# Génère une clé sans passphrase (sera utilisée en non-interactif par git)
sudo -u echo ssh-keygen -t ed25519 -C "echo-deploy@$(hostname)" \
  -f /opt/echo/.ssh/id_ed25519 -N ""

# Ajoute GitHub aux known_hosts (évite le prompt au premier clone)
sudo -u echo bash -c 'ssh-keyscan github.com >> /opt/echo/.ssh/known_hosts'

# Affiche la clé publique à copier sur GitHub
sudo cat /opt/echo/.ssh/id_ed25519.pub
```

Sur GitHub : **repo → Settings → Deploy keys → Add deploy key**
- Title : `VPS prod`
- Key : colle la sortie ci-dessus
- **Allow write access** : laisse décoché (lecture seule suffit pour déployer)

Vérifie :
```bash
sudo -u echo ssh -T git@github.com
# Hi <toi>/projet_echo! You've successfully authenticated...
```

Ensuite seulement, lance `sudo ./install.sh`.

Le script installera Node 20, PostgreSQL, Redis, PM2, certbot, clonera le repo,
créera l'utilisateur système `echo`, la DB, le vhost NGINX, le certificat TLS et
lancera le backend en mode daemon (reboot-proof via systemd).

**Important** : au premier run, le script crée `backend/.env` depuis l'exemple
et s'arrête. Édite-le (S3, ALLOWED_ORIGINS — minimum) puis relance le script.

## Mises à jour

```bash
sudo -u echo bash /opt/echo/backend/deploy/deploy.sh
```

Git pull → `npm ci` → migrations → `pm2 reload` (zéro downtime).

## Commandes utiles

```bash
pm2 status                    # est-ce que ça tourne ?
pm2 logs echo-backend         # tail logs
pm2 monit                     # CPU/RAM en live
systemctl status nginx        # état NGINX
sudo nginx -t                 # valider config NGINX avant reload
sudo certbot renew --dry-run  # test renouvellement TLS
```

## Fichiers

| Fichier | Rôle |
|---|---|
| `install.sh` | Install one-shot (à lancer une fois) |
| `deploy.sh` | Redéploiement (à lancer à chaque release) |
| `nginx-echo.conf` | vhost NGINX (reverse proxy HTTP + WS) |
| `../ecosystem.config.js` | config PM2 |
| `../.env.example` | variables d'environnement à remplir |

## Architecture en place

```
Internet ─── :443 ──► NGINX (TLS, WS upgrade)
                         │
                         └── proxy_pass ──► 127.0.0.1:3000 (Node, PM2)
                                                │
                                                ├── PostgreSQL (127.0.0.1:5432)
                                                ├── Redis       (127.0.0.1:6379)
                                                └── S3 externe (uploads)
```

Le port 3000 n'est **jamais** exposé à internet (ufw + bind 127.0.0.1).

## Quand scaler ?

Aujourd'hui PM2 est en `fork` avec 1 instance — Socket.io a besoin de sticky
sessions entre plusieurs instances. Quand tu veux scaler :

1. Brancher `@socket.io/redis-adapter` sur l'instance Redis déjà présente
2. Passer `ecosystem.config.js` à `instances: 'max'` + `exec_mode: 'cluster'`
3. Ajouter `ip_hash;` dans l'upstream NGINX pour la sticky session
