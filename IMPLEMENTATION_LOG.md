# Echo — Journal d'implémentation

> Traçabilité complète de l'évolution du projet Echo lors de son implémentation.
> Chaque changement structurant doit être consigné ici avec date, scope et motivation.

---

## Convention

Format des entrées :

```
### [YYYY-MM-DD] — <Scope> — <Titre court>
**Type:** feature | fix | refactor | infra | docs | chore
**Composant:** web | backend | mobile | ios | android | desktop | shared | infra
**Résumé:** 1-2 phrases sur le changement et sa motivation.
**Fichiers clés:** liste des fichiers/dossiers impactés.
**Statut:** done | in-progress | blocked
```

---

## Vue d'ensemble des composants

| Composant | Techno | Dossier | Statut |
|---|---|---|---|
| Web (marketing + app) | Vue 3 + Vite + Tailwind | `web/` | — |
| Backend (API + WS) | Node.js 20 + Express + Socket.io | `backend/` | — |
| Mobile (iOS + Android) | Flutter 3.x | `mobile/` | — |
| iOS natif (Share + Widget) | Swift | `mobile/ios/` | — |
| Desktop (Win/Mac/Linux) | Electron 28+ | `desktop/` | — |

---

## Journal chronologique

### [2026-04-17] — projet — Bootstrap du repository
**Type:** infra
**Composant:** shared
**Résumé:** Création du fichier de suivi `IMPLEMENTATION_LOG.md` pour assurer la traçabilité de toutes les évolutions à venir.
**Fichiers clés:** `IMPLEMENTATION_LOG.md`
**Statut:** done

### [2026-04-17] — desktop — Scaffolding Electron (Win/Mac/Linux)
**Type:** feature
**Composant:** desktop
**Résumé:** Bootstrap de l'app Electron avec architecture main / preload / renderer et `contextIsolation`. Surveillance du presse-papiers (texte + image, polling 500ms) avec hash d'image pour éviter les doublons, chiffrement AES-256-GCM (clé persistée via `electron-store`), client Socket.io, system tray, IPC via preload. UI renderer : titlebar custom + historique + recherche. `electron-builder` configuré pour DMG/ZIP (mac), NSIS/portable (win), AppImage/deb (linux).
**Fichiers clés:** `desktop/package.json`, `desktop/src/main/{index,clipboard,encryption,websocket,store,tray}.js`, `desktop/src/preload/index.js`, `desktop/src/renderer/{index.html,styles.css,app.js}`, `desktop/.gitignore`, `desktop/README.md`
**Statut:** done

### [2026-04-17] — ios — Share Extension + Widget natifs Swift
**Type:** feature
**Composant:** ios
**Résumé:** Ajout des targets natifs iOS dans `mobile/ios/` : `ShareExtension/ShareViewController.swift` (capte texte / URL / image via `NSExtensionItem` et écrit dans App Group `group.io.echo.app`) et `EchoWidget/EchoWidget.swift` (widget SwiftUI affichant le dernier élément avec deep-link `echo://sync`). Entitlements créés pour Share Extension, Widget et Runner (App Group + keychain-access-groups). Documentation dans `mobile/ios/README-NATIVE.md` pour le câblage Xcode (les targets doivent être ajoutés manuellement).
**Fichiers clés:** `mobile/ios/ShareExtension/{ShareViewController.swift,Info.plist,ShareExtension.entitlements}`, `mobile/ios/EchoWidget/{EchoWidget.swift,Info.plist,EchoWidget.entitlements}`, `mobile/ios/Runner/Runner.entitlements`, `mobile/ios/README-NATIVE.md`
**Statut:** done — reste à lier dans Xcode (targets à créer manuellement)

### [2026-04-17] — mobile — Scaffolding Flutter + service Android background
**Type:** feature
**Composant:** mobile / android
**Résumé:** Bootstrap du projet Flutter (`flutter create` org `io.echo`, iOS + Android) avec architecture Riverpod. Ajout des dépendances du spec (socket_io_client, encrypt, hive, secure_storage, flutter_background_service, home_widget, receive_sharing_intent, google/apple sign-in, riverpod, go_router). Services core : `EncryptionService` (AES-256-GCM), `WebSocketService`, `ClipboardService` (polling 500ms), `StorageService` (Hive), `SyncService` (orchestrateur). Écrans : Onboarding, Login, History, ItemDetail, Devices, Settings. Côté Android natif : `ClipboardBackgroundService.kt` (foreground service + `OnPrimaryClipChangedListener`) + AndroidManifest.xml mis à jour (permissions FOREGROUND_SERVICE_DATA_SYNC, POST_NOTIFICATIONS, INTERNET, intent-filter SEND).
**Fichiers clés:** `mobile/pubspec.yaml`, `mobile/lib/main.dart`, `mobile/lib/core/**`, `mobile/lib/features/**`, `mobile/lib/router/app_router.dart`, `mobile/lib/models/clipboard_item.dart`, `mobile/android/app/src/main/kotlin/io/echo/echo/ClipboardBackgroundService.kt`, `mobile/android/app/src/main/AndroidManifest.xml`, `mobile/.gitignore`
**Statut:** done

### [2026-04-17] — backend — Scaffolding Node.js (API + WebSocket)
**Type:** feature
**Composant:** backend
**Résumé:** Bootstrap du backend Echo : Express + Socket.io + Redis + PostgreSQL + MinIO/S3 + JWT. Handlers WebSocket `clipboard:push/receive/history/delete` avec historique Redis (50 derniers + TTL 24h). Routes REST pour auth (register/login avec enrôlement device), devices, history et upload multipart (jusqu'à 100MB). Migration SQL initiale (`users`, `devices`, `clipboard_items`). Dockerfile + docker-compose pour env de dev.
**Fichiers clés:** `backend/src/server.js`, `backend/src/websocket/**`, `backend/src/api/**`, `backend/src/storage/**`, `backend/src/auth/jwt.js`, `backend/migrations/001_init.sql`, `backend/docker-compose.yml`, `backend/Dockerfile`, `backend/.env.example`, `backend/.gitignore`
**Statut:** done

### [2026-04-17] — web — Scaffolding Vue 3
**Type:** feature
**Composant:** web
**Résumé:** Bootstrap du site marketing Echo en Vue 3 + Vite + TailwindCSS + Vue Router + Pinia. Design system (tokens Material 3) extrait des maquettes HTML `UI_UX/stitch_echo_site_web_marketing_landing_page/` vers `tailwind.config.js`. Pages : Home (hero + features bento), Pricing (3 plans), Download (5 plateformes).
**Fichiers clés:** `web/package.json`, `web/vite.config.js`, `web/tailwind.config.js`, `web/src/**`, `web/.gitignore`, `web/README.md`
**Statut:** done

