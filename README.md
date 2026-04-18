<div align="center">

<img src="logos/echo-lockup-512.png" alt="Echo" width="320" />

### Le presse-papiers universel, chiffré de bout en bout

Synchronisez texte, images, liens et fichiers entre **iOS, Android, Windows, macOS et Linux** — en temps réel, sans que personne (pas même nous) ne puisse lire votre contenu.

<p>
  <img src="https://img.shields.io/badge/status-beta-9b59b6?style=for-the-badge" alt="beta" />
  <img src="https://img.shields.io/badge/license-proprietary-1e293b?style=for-the-badge" alt="license" />
  <img src="https://img.shields.io/badge/E2E-AES--256--GCM-0ea5e9?style=for-the-badge" alt="aes-256-gcm" />
</p>

<p>
  <img src="https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white" alt="node" />
  <img src="https://img.shields.io/badge/Electron-28+-47848F?logo=electron&logoColor=white" alt="electron" />
  <img src="https://img.shields.io/badge/Flutter-3.x-02569B?logo=flutter&logoColor=white" alt="flutter" />
  <img src="https://img.shields.io/badge/Vue-3-4FC08D?logo=vue.js&logoColor=white" alt="vue" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white" alt="postgres" />
  <img src="https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white" alt="redis" />
</p>

</div>

---

## Sommaire

- [Le projet](#le-projet)
- [Aperçu visuel](#aperçu-visuel)
- [Architecture](#architecture)
- [Structure du monorepo](#structure-du-monorepo)
- [Installation](#installation)
  - [1. Cloner & prérequis](#1-cloner--prérequis)
  - [2. Backend (Node.js)](#2-backend-nodejs)
  - [3. Desktop (Electron)](#3-desktop-electron)
  - [4. Mobile (Flutter)](#4-mobile-flutter)
  - [5. Site web (Vue 3)](#5-site-web-vue-3)
- [Utilisation](#utilisation)
- [Configuration](#configuration)
- [Sécurité](#sécurité)
- [Déploiement](#déploiement)
- [Ressources](#ressources)

---

## Le projet

**Echo** est une solution complète de **synchronisation universelle du presse-papiers**. Le but est simple : ce que vous copiez sur un appareil est immédiatement disponible sur tous les autres, en moins d'une seconde, sans compromis sur la vie privée.

Aucune solution existante ne couvre à la fois **tous les systèmes d'exploitation grand public**, **tous les types de médias** (texte, images, liens, fichiers, plus tard audio/vidéo), **en temps réel** et **avec un chiffrement de bout en bout réel** — où le serveur ne voit jamais le contenu en clair.

### Fonctionnalités

| | |
|---|---|
| 🔄 **Sync temps réel** | Copie disponible sur tous les appareils en < 1 s via WebSocket (Socket.io). |
| 🔐 **Chiffrement E2E** | AES-256-GCM côté client. La clé est générée localement et ne quitte jamais vos appareils. |
| 🖼️ **Multi-média** | Texte, liens cliquables, images, fichiers (audio / vidéo prévus). |
| 📚 **Historique** | 50 derniers éléments accessibles, favoris, recherche, filtres. |
| 🧷 **Multi-appareils** | Plusieurs terminaux par compte, liste et révocation depuis l'app. |
| ⏲️ **TTL automatique** | Contenu purgé après 24 h par défaut (configurable). |
| ✈️ **Mode hors-ligne** | File d'attente locale : la sync reprend à la reconnexion. |
| 🌐 **i18n** | Français et anglais de base, facilement extensible. |
| 🌗 **Thèmes** | Clair / sombre / système, palette Material 3 cohérente sur toutes les plateformes. |

---

## Aperçu visuel

### Desktop — Electron (macOS / Windows / Linux)

<table>
  <tr>
    <td align="center" width="33%">
      <img src="UI_UX/stitch_echo_application_desktop_electron/synclip_onboarding/screen.png" alt="Onboarding" /><br/>
      <sub><b>Onboarding</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="UI_UX/stitch_echo_application_desktop_electron/synclip_history_macos_dark/screen.png" alt="Historique" /><br/>
      <sub><b>Historique — macOS dark</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="UI_UX/stitch_echo_application_desktop_electron/synclip_settings/screen.png" alt="Paramètres" /><br/>
      <sub><b>Paramètres</b></sub>
    </td>
  </tr>
  <tr>
    <td colspan="3" align="center">
      <img src="UI_UX/stitch_echo_application_desktop_electron/synclip_history_tray_windows_11_dark/screen.png" alt="Tray Windows 11" width="60%" /><br/>
      <sub><b>Tray — Windows 11</b></sub>
    </td>
  </tr>
</table>

### Mobile — Flutter (iOS / Android)

<table>
  <tr>
    <td align="center" width="25%">
      <img src="UI_UX/stitch_echo_application_mobile_flutter_ios_android/onboarding_1_light_ios/screen.png" alt="Onboarding iOS" /><br/>
      <sub>Onboarding iOS</sub>
    </td>
    <td align="center" width="25%">
      <img src="UI_UX/stitch_echo_application_mobile_flutter_ios_android/home_screen_dark_ios/screen.png" alt="Historique iOS" /><br/>
      <sub>Historique — iOS dark</sub>
    </td>
    <td align="center" width="25%">
      <img src="UI_UX/stitch_echo_application_mobile_flutter_ios_android/devices_light_android/screen.png" alt="Devices Android" /><br/>
      <sub>Appareils — Android</sub>
    </td>
    <td align="center" width="25%">
      <img src="UI_UX/stitch_echo_application_mobile_flutter_ios_android/settings_dark_ios/screen.png" alt="Settings iOS" /><br/>
      <sub>Paramètres — iOS</sub>
    </td>
  </tr>
</table>

### Site marketing — Vue 3

<table>
  <tr>
    <td align="center" width="50%">
      <img src="UI_UX/stitch_echo_site_web_marketing_landing_page/homepage_desktop_light/screen.png" alt="Landing clair" /><br/>
      <sub>Homepage — clair</sub>
    </td>
    <td align="center" width="50%">
      <img src="UI_UX/stitch_echo_site_web_marketing_landing_page/homepage_desktop_dark/screen.png" alt="Landing sombre" /><br/>
      <sub>Homepage — sombre</sub>
    </td>
  </tr>
</table>

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                           CLIENTS                                │
│                                                                  │
│   ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐    │
│   │ Flutter  │   │ Flutter  │   │ Electron │   │ Electron │    │
│   │   iOS    │   │ Android  │   │ Windows  │   │  macOS   │    │
│   └────┬─────┘   └────┬─────┘   └────┬─────┘   └────┬─────┘    │
│        │              │              │              │           │
└────────┼──────────────┼──────────────┼──────────────┼──────────┘
         │              │              │              │
         └──────────────┴──────┬───────┴──────────────┘
                               │ WSS + REST (payloads chiffrés)
                               │
┌──────────────────────────────▼──────────────────────────────────┐
│                      BACKEND (Node.js 20)                        │
│                                                                  │
│   ┌────────────┐   ┌────────────┐   ┌────────────┐              │
│   │ WebSocket  │   │  REST API  │   │    Auth    │              │
│   │ Socket.io  │   │  Express   │   │ JWT+OAuth2 │              │
│   └─────┬──────┘   └─────┬──────┘   └─────┬──────┘              │
│         │                │                │                      │
│   ┌─────▼──────┐   ┌─────▼──────┐   ┌─────▼──────┐              │
│   │   Redis    │   │ MinIO / S3 │   │ PostgreSQL │              │
│   │ (live tmp) │   │ (médias)   │   │ (comptes)  │              │
│   └────────────┘   └────────────┘   └────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

### Stack

| Couche | Technologie |
|---|---|
| Mobile | Flutter 3.x (Dart), NDK 27, Kotlin 2.1 côté Android |
| Desktop | Electron 28+, `electron-store`, `electron-builder` |
| Backend | Node.js 20 + Express 4 + Socket.io 4 |
| Realtime / cache | Redis 7 |
| Base de données | PostgreSQL 16 |
| Stockage médias | MinIO (dev) / S3 (prod) |
| Auth | JWT + OAuth2 (Google, Apple) |
| Chiffrement | AES-256-GCM côté client uniquement |
| Site web | Vue 3 + Vite + TailwindCSS |

---

## Structure du monorepo

```
projet_echo/
├── backend/          Node.js — API REST + WebSocket + migrations + deploy
├── desktop/          Electron — Windows / macOS / Linux
├── mobile/           Flutter — iOS (Swift extensions) + Android (Kotlin service)
├── web/              Vue 3 — site marketing et landing
├── logos/            Logos SVG/PNG/WebP + icônes tray
├── charte_graphique/ Guide de marque (couleurs, typo)
├── UI_UX/            Maquettes par plateforme (stitch)
└── idea-and-technical-specs.md   Spec technique complète
```

Chaque dossier a son propre `README.md` dédié.

---

## Installation

### 1. Cloner & prérequis

```bash
git clone <repo> projet_echo
cd projet_echo
```

**Outils requis selon les composants** :

| Composant | Requis |
|---|---|
| Backend | Node.js 20+, Docker (pour Postgres/Redis/MinIO) |
| Desktop | Node.js 20+, npm |
| Mobile Android | Flutter 3.x, Android SDK 35, **NDK 27.0.12077973**, JDK 17 |
| Mobile iOS | Xcode 15+, CocoaPods, un Mac |
| Web | Node.js 20+, npm |

### 2. Backend (Node.js)

```bash
cd backend
cp .env.example .env
docker compose up -d redis postgres minio
npm install
npm run migrate
npm run dev                 # http://localhost:3000
```

Endpoints principaux :

| Méthode | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Inscription + enrôlement du device |
| POST | `/api/auth/login` | Connexion + enrôlement |
| GET | `/api/clipboard/history` | 50 derniers éléments (Redis) |
| DELETE | `/api/clipboard/:id` | Supprime un élément |
| GET | `/api/devices` | Liste les devices du compte |
| DELETE | `/api/devices/:id` | Révoque un device |
| POST | `/api/upload` | Upload média (multipart) |
| GET | `/health` | Healthcheck |

WebSocket : `wss://api.echo.io` avec `auth: { token }` — événements `clipboard:push`, `clipboard:receive`, `clipboard:history`, `clipboard:delete`, `clipboard:deleted`, `device:heartbeat`.

Détails dans [backend/README.md](backend/README.md).

### 3. Desktop (Electron)

```bash
cd desktop
npm install
npm run dev:offline         # UI seule, sans backend
# ou
npm start                   # se connecte à ECHO_WS_URL
```

| Commande | Effet |
|---|---|
| `npm start` | Lance l'app. Connecte le WebSocket si token non-anonyme. |
| `npm run dev` | Idem + port d'inspection Node. |
| `npm run dev:offline` | Force le mode hors-ligne (pas de WebSocket). |
| `npm run reset` | Purge `echo.json` (retrouver l'onboarding). |
| `npm run build:mac` / `build:win` / `build:linux` | Distribuable via electron-builder. |

**Raccourci global** : `Cmd+Shift+V` (macOS) ou `Ctrl+Shift+V` (Windows/Linux) ouvre l'historique depuis n'importe où.

Détails dans [desktop/README.md](desktop/README.md).

### 4. Mobile (Flutter)

```bash
cd mobile
flutter pub get
flutter run                     # device/émulateur détecté
flutter run -d <device-id>      # cible explicite
flutter devices                 # lister les cibles
```

Android, points à connaître :

- **NDK** : `27.0.12077973` requis (installable via `sdkmanager "ndk;27.0.12077973"`).
- **JDK** : 17.
- **minSdk** : 23 (dépendance `androidx.glance`).
- **Core library desugaring** activé pour `flutter_local_notifications`.

iOS, points à connaître :

- Ouvrez `mobile/ios/Runner.xcworkspace` dans Xcode pour signer.
- `ShareExtension` et `EchoWidget` sont des cibles natives Swift.

### 5. Site web (Vue 3)

```bash
cd web
npm install
npm run dev                 # http://localhost:5173
npm run build
npm run preview
```

Détails dans [web/README.md](web/README.md).

---

## Utilisation

### Premier lancement

1. **Onboarding** — choisissez « Se connecter avec Google » (compte cloud) ou « Continuer sans compte » (mode local).
2. **Clé de chiffrement** — générée automatiquement et stockée localement (macOS Keychain / Windows Credential Manager / Keystore Android / Keychain iOS).
3. **Vérifiez l'empreinte** dans *Paramètres → Sécurité* sur chaque appareil pour confirmer que la clé est bien identique.

### Au quotidien

- Copiez (`Cmd/Ctrl+C`) — l'élément est chiffré, envoyé et apparaît sur vos autres appareils en < 1 s.
- Ouvrez l'historique via l'icône tray, le raccourci global, ou l'icône de l'app.
- Épinglez un élément en favori (☆), prévisualisez-le en grand, recopiez-le d'un clic.
- Filtrez par type (Texte / Liens / Images / Fichiers) ou recherchez.

### Appareils

Dans *Paramètres → Appareils*, chaque terminal connecté est listé avec son dernier heartbeat. Un clic permet de **révoquer** un appareil perdu ou volé.

---

## Configuration

### Variables d'environnement — Backend

Toutes définies dans [backend/.env.example](backend/.env.example).

| Variable | Défaut | Rôle |
|---|---|---|
| `PORT` | `3000` | Port HTTP |
| `NODE_ENV` | `development` | Mode d'exécution |
| `JWT_SECRET` | *(à changer)* | Signature des tokens |
| `JWT_EXPIRES_IN` | `7d` | Durée de vie des tokens |
| `REDIS_URL` | `redis://localhost:6379` | Connexion Redis |
| `DATABASE_URL` | `postgresql://echo:echo@localhost:5432/echo` | Connexion Postgres |
| `S3_ENDPOINT` / `S3_BUCKET` / `S3_ACCESS_KEY` / `S3_SECRET_KEY` | MinIO local | Stockage médias |
| `S3_PUBLIC_URL` | `http://localhost:9000/echo` | URL publique des blobs |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | *(vide)* | OAuth Google |
| `APPLE_CLIENT_ID` / `APPLE_TEAM_ID` | *(vide)* | OAuth Apple |
| `ALLOWED_ORIGINS` | `localhost:5173,localhost:5174` | CORS |

### Variables d'environnement — Desktop

| Variable | Défaut | Rôle |
|---|---|---|
| `ECHO_WS_URL` | `http://localhost:3000` | URL du backend |
| `ECHO_OFFLINE` | *(non défini)* | `1` désactive le WebSocket |

### Paramètres utilisateur

Depuis *Paramètres* dans l'app :

- **Général** — langue (FR / EN), thème (clair / sombre / système), lancement au démarrage, raccourci global.
- **Sync** — synchronisation automatique, auto-paste à la réception, vider l'historique local.
- **Confidentialité** — statut du chiffrement, télémétrie (désactivée par défaut).
- **Sécurité** — empreinte de la clé, rotation de clé, stockage.
- **Compte** — mode local / connecté, déconnexion.

---

## Sécurité

Echo chiffre tous les contenus **côté client** avec **AES-256-GCM** :

- La clé est générée localement à la première ouverture et stockée dans le keystore du système.
- Elle ne quitte jamais les appareils — le serveur ne voit **que du ciphertext** et un IV.
- Chaque appareil ajouté doit **recevoir la clé hors-bande** (QR code entre appareils — à venir).
- L'empreinte SHA-256 tronquée de la clé est affichée dans *Sécurité* : elle doit être identique sur tous vos appareils.
- TTL côté serveur (24 h par défaut) : les blobs et le cache Redis sont purgés automatiquement.
- Les tokens JWT sont signés avec `JWT_SECRET` et expirent (7 jours par défaut).

> ⚠️ Le serveur est **honnête-mais-curieux** : même un administrateur ne peut pas lire vos presse-papiers. Si vous perdez votre clé et tous vos appareils, le contenu est irrécupérable — par design.

---

## Déploiement

Le backend est prévu pour un **VPS Debian/Ubuntu** avec PM2 + Nginx + Let's Encrypt.

- [backend/deploy/install.sh](backend/deploy/install.sh) — provisionne Node 20, Redis, Postgres, MinIO, PM2, Nginx, Certbot.
- [backend/deploy/deploy.sh](backend/deploy/deploy.sh) — pull, `npm ci`, `npm run migrate`, reload PM2.
- [backend/deploy/nginx-echo.conf](backend/deploy/nginx-echo.conf) — reverse proxy HTTPS + WebSocket.
- [backend/deploy/README.md](backend/deploy/README.md) — procédure complète, y compris l'ajout d'un **deploy key SSH** GitHub pour un repo privé.

Les builds desktop signés sont produits via `npm run build:{mac,win,linux}` dans `desktop/`.

---

## Ressources

- 📘 **Spécification technique complète** → [idea-and-technical-specs.md](idea-and-technical-specs.md)
- 🎨 **Charte graphique** → [charte_graphique/](charte_graphique/)
- 🖼️ **Maquettes UI par plateforme** → [UI_UX/](UI_UX/)
- 🏷️ **Logos** (SVG / PNG / WebP) → [logos/](logos/)
- 📒 **Journal d'implémentation** → [IMPLEMENTATION_LOG.md](IMPLEMENTATION_LOG.md)

---

<div align="center">

<img src="logos/echo-mark-128.png" alt="Echo" width="64" />

**Echo** — © Tous droits réservés.

</div>
