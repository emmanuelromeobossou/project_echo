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


| Composant                  | Techno                           | Dossier       | Statut |
| -------------------------- | -------------------------------- | ------------- | ------ |
| Web (marketing + app)      | Vue 3 + Vite + Tailwind          | `web/`        | —      |
| Backend (API + WS)         | Node.js 20 + Express + Socket.io | `backend/`    | —      |
| Mobile (iOS + Android)     | Flutter 3.x                      | `mobile/`     | —      |
| iOS natif (Share + Widget) | Swift                            | `mobile/ios/` | —      |
| Desktop (Win/Mac/Linux)    | Electron 28+                     | `desktop/`    | —      |


---

## Journal chronologique

### [2026-04-17] — projet — Bootstrap du repository

**Type:** infra
**Composant:** shared
**Résumé:** Création du fichier de suivi `IMPLEMENTATION_LOG.md` pour assurer la traçabilité de toutes les évolutions à venir.
**Fichiers clés:** `IMPLEMENTATION_LOG.md`
**Statut:** done

### [2026-04-17] — desktop — Fix fenêtre invisible au lancement

**Type:** fix
**Composant:** desktop
**Résumé:** `BrowserWindow({ show: false })` sans appel ultérieur à `show()` → fenêtre jamais visible. Ajout d'un `ready-to-show` qui affiche et focus la fenêtre, plus `app.on('activate')` pour macOS (re-show sur clic dock).
**Fichiers clés:** `desktop/src/main/index.js`
**Statut:** done

### [2026-04-17] — desktop — Fix ERR_REQUIRE_ESM (electron-store)

**Type:** fix
**Composant:** desktop
**Résumé:** `electron-store` v10 est ESM-only → incompatible avec le main process CJS d'Electron. Downgrade en v8.2 (dernière ligne CJS) pour garder `require()` sans avoir à convertir le main en ESM.
**Fichiers clés:** `desktop/package.json`, `desktop/src/main/store.js`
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
**Fichiers clés:** `mobile/pubspec.yaml`, `mobile/lib/main.dart`, `mobile/lib/core/`**, `mobile/lib/features/**`, `mobile/lib/router/app_router.dart`, `mobile/lib/models/clipboard_item.dart`, `mobile/android/app/src/main/kotlin/io/echo/echo/ClipboardBackgroundService.kt`, `mobile/android/app/src/main/AndroidManifest.xml`, `mobile/.gitignore`
**Statut:** done

### [2026-04-17] — backend — Scaffolding Node.js (API + WebSocket)

**Type:** feature
**Composant:** backend
**Résumé:** Bootstrap du backend Echo : Express + Socket.io + Redis + PostgreSQL + MinIO/S3 + JWT. Handlers WebSocket `clipboard:push/receive/history/delete` avec historique Redis (50 derniers + TTL 24h). Routes REST pour auth (register/login avec enrôlement device), devices, history et upload multipart (jusqu'à 100MB). Migration SQL initiale (`users`, `devices`, `clipboard_items`). Dockerfile + docker-compose pour env de dev.
**Fichiers clés:** `backend/src/server.js`, `backend/src/websocket/`**, `backend/src/api/**`, `backend/src/storage/**`, `backend/src/auth/jwt.js`, `backend/migrations/001_init.sql`, `backend/docker-compose.yml`, `backend/Dockerfile`, `backend/.env.example`, `backend/.gitignore`
**Statut:** done

### [2026-04-17] — web — Scaffolding Vue 3

**Type:** feature
**Composant:** web
**Résumé:** Bootstrap du site marketing Echo en Vue 3 + Vite + TailwindCSS + Vue Router + Pinia. Design system (tokens Material 3) extrait des maquettes HTML `UI_UX/stitch_echo_site_web_marketing_landing_page/` vers `tailwind.config.js`. Pages : Home (hero + features bento), Pricing (3 plans), Download (5 plateformes).
**Fichiers clés:** `web/package.json`, `web/vite.config.js`, `web/tailwind.config.js`, `web/src/`**, `web/.gitignore`, `web/README.md`
**Statut:** done

### [2026-04-17] — web — Refonte Pricing & Download selon maquettes

**Type:** refactor
**Composant:** web
**Résumé:** Les premières versions de `PricingView.vue` et `DownloadView.vue` étaient des grilles simplifiées qui ne respectaient pas les maquettes `UI_UX/.../pricing_page_desktop/code.html` et `.../download_page_desktop/code.html`. Réécriture fidèle : Pricing = hero gradient « Commencez gratuitement », toggle Mensuel/Annuel, 3 cartes avec badge POPULAR sur Pro (ring primary), tableau de comparaison Material 3 et FAQ `<details>`. Download = bandeau de détection de plateforme via `navigator.userAgent`, mockup UI abstrait (deux cartes inclinées), bento Windows / Linux (.deb/AppImage) / iOS / Android, requirements + timeline changelog.
**Fichiers clés:** `web/src/views/PricingView.vue`, `web/src/views/DownloadView.vue`
**Statut:** done

### [2026-04-17] — all — Internationalisation (fr + en) toutes plateformes

**Type:** feature
**Composant:** web / desktop / mobile / backend / ios-natif
**Résumé:** Ajout complet du système i18n (français + anglais) sur toutes les plateformes, avec structure extensible pour futures langues. (1) **Web** : `vue-i18n` v10 en mode Composition (`legacy: false`), `t()` pour les chaînes, `tm()` pour les tableaux (plans pricing, FAQ, timeline), détection auto via `navigator.language`, persistance via `localStorage` (`echo.locale`), composant `LanguageSwitcher.vue` (dropdown accessible, close-on-outside-click) monté dans la TopNav desktop + menu mobile. (2) **Desktop Electron** : helper JSON lu côté main (`desktop/src/main/i18n.js`), persistance via `electron-store`, IPC handlers `i18n:get-locale` / `i18n:set-locale` / `i18n:messages`, préload expose `echo.i18n.`*, renderer utilise attributs `data-i18n="key"` et `data-i18n-attr="attr:key"` pour patcher le DOM au boot + sur changement de locale, tray reconstruit via `refreshTray()` quand la locale bascule, sélecteur segmented fr/en ajouté dans Paramètres → Général. (3) **Mobile Flutter** : `flutter_localizations` + `intl`, `AppLocalizations` hand-rolled avec extension `context.l10n`, `LocaleController` Riverpod persistant dans Hive `settings`, dropdown Système/Français/Anglais dans Paramètres, `MaterialApp.router` câblé avec `supportedLocales` + `localizationsDelegates`, tous les écrans (Onboarding, Login, History, ItemDetail, Devices, Settings) migrés. (4) **Backend Node.js** : dictionnaires `backend/src/i18n/{en,fr}.json` (errors + status), helper `t(key, locale, params)`, middleware `locale.middleware.js` qui priorise `?lang=` puis `Accept-Language`, expose `req.locale` + `req.t`, ajoute header `Content-Language`, `error.middleware` retourne désormais `{error, message}` localisés, `auth.middleware` et `auth.routes` traduisent leurs 4xx inline. (5) **iOS natif** : dossiers `en.lproj/` et `fr.lproj/` pour `ShareExtension` et `EchoWidget` avec `Localizable.strings` + `InfoPlist.strings` (`CFBundleDisplayName`), `EchoWidget.swift` consomme `NSLocalizedString`, `README-NATIVE.md` documente la manipulation Xcode (`Project → Info → Localizations → add French`).
**Fichiers clés:** `web/src/i18n/{index.js,locales/{fr,en}.json}`, `web/src/components/LanguageSwitcher.vue`, `web/src/{main.js,views/*,components/*}`, `desktop/src/main/i18n.js`, `desktop/src/renderer/i18n/{fr,en}.json`, `desktop/src/renderer/i18n.js`, `desktop/src/renderer/{index.html,app.js}`, `desktop/src/preload/index.js`, `desktop/src/main/{index.js,tray.js,store.js}`, `mobile/pubspec.yaml`, `mobile/lib/l10n/{app_localizations.dart,locale_provider.dart,strings_en.dart,strings_fr.dart}`, `mobile/lib/main.dart`, `mobile/lib/features/**/*.dart`, `backend/src/i18n/{index.js,fr.json,en.json}`, `backend/src/api/middleware/{locale,error,auth}.middleware.js`, `backend/src/server.js`, `backend/src/api/routes/auth.routes.js`, `mobile/ios/ShareExtension/{en,fr}.lproj/{Localizable,InfoPlist}.strings`, `mobile/ios/EchoWidget/{en,fr}.lproj/{Localizable,InfoPlist}.strings`, `mobile/ios/EchoWidget/EchoWidget.swift`, `mobile/ios/README-NATIVE.md`
**Statut:** done — structure prête pour ajout rapide de nouvelles langues (copier un fichier catalogue existant et l'ajouter dans la liste `SUPPORTED` du helper concerné)

### [2026-04-17] — all — Logo Echo : déclinaisons, WebP et intégration cross-platform

**Type:** feature
**Composant:** shared / web / desktop / mobile / ios-natif
**Résumé:** Génération complète des déclinaisons de l'identité visuelle à partir de `logos/simple.jpeg` et de la charte (`charte_graphique/`). Palette extraite : Deep Navy `#1a2b4d` → Bright Blue `#2a75bb` → highlight `#5cb4e6` ; wordmark « echo » (Nunito 800, tracking -3, bas-de-casse). (1) **SVG** : `echo-mark.svg` (3 arcs concentriques, stroke round, gradient diagonal), variantes `echo-mark-mono.svg` (tray template), `echo-mark-white.svg`, `echo-mark-navy.svg`, `echo-lockup.svg` / `echo-lockup-white.svg` (mark + mot-marque vertical), `echo-horizontal.svg` (inline). (2) **Rasterisation sans dépendance** : `logos/generate.js` — encodeur PNG pur Node (zlib + CRC32 custom) + rendu pixel des arcs avec anti-aliasing (distance-champ `|√(dx²+dy²) − r| − w/2`), puis `sips` pour redimensionner le lockup `simple.jpeg` et `cwebp -q 82/90` pour les WebP web. Sorties : `echo-mark-{16..1024}.png/.webp`, variantes white/navy, `tray-iconTemplate@{1,2}x.png` (macOS), `tray-icon@{1,2}x.png` (Win/Linux), `echo-lockup-{256,512,1024}.{png,webp}`. (3) **Web** : `web/public/logos/` servi statiquement, `index.html` favicon SVG + PNG 32 + apple-touch, `TopNav.vue` et `SiteFooter.vue` utilisent `<picture>` avec source WebP et fallback PNG, wordmark en lowercase. (4) **Desktop Electron** : `desktop/assets/{tray-iconTemplate,tray-icon}*.png` + `icon.png` 256 pour la fenêtre et le packaging (`electron-builder` mac/win/linux), titlebar + onboarding card + sidenav avatar rendent le logo SVG inline (gradient identique) au lieu du placeholder. (5) **Flutter** : `mobile/assets/icons/echo-mark-{64,128,256,512}.png` bundlés, OnboardingScreen et LoginScreen affichent le mark via `Image.asset`, tous les `mipmap-*/ic_launcher.png` régénérés aux 5 densités Android. (6) **iOS** : `Runner/Assets.xcassets/AppIcon.appiconset/` reconstruit (20 à 1024 px, 16 tailles), le 1024 reçoit un fond dégradé plein (App Store interdit l'alpha) ; widget : `EchoWidget/Assets.xcassets/EchoLogo.imageset/` (1x/2x/3x) + `BrandBlue.colorset`, `EchoWidgetView` affiche le logo avant l'icône de type. Le script `generate.js` est idempotent (resort de toutes les tailles à chaque run) et documenté en tête (`sips` + `cwebp` requis sur macOS).
**Fichiers clés:** `logos/{echo-*.svg,generate.js,*.png,*.webp,favicon.png}`, `web/index.html`, `web/public/logos/`, `web/src/components/{TopNav,SiteFooter}.vue`, `desktop/assets/{icon,tray-*}.png`, `desktop/src/main/index.js`, `desktop/package.json`, `desktop/src/renderer/{index.html,styles.css}`, `mobile/assets/icons/`, `mobile/android/app/src/main/res/mipmap-*/ic_launcher.png`, `mobile/ios/Runner/Assets.xcassets/AppIcon.appiconset/*.png`, `mobile/ios/EchoWidget/Assets.xcassets/{EchoLogo.imageset,BrandBlue.colorset}/`, `mobile/ios/EchoWidget/EchoWidget.swift`, `mobile/lib/features/{onboarding/onboarding_screen,auth/login_screen}.dart`
**Statut:** done — le script `node logos/generate.js` est le point d'entrée unique pour régénérer l'ensemble des déclinaisons si `simple.jpeg` change.

### [2026-04-17] — desktop — Flow onboarding/settings/history + tray OS-aware

**Type:** refactor
**Composant:** desktop
**Résumé:** Le renderer initial n'affichait qu'un panneau historique unique. Réécriture complète pour respecter les quatre maquettes `UI_UX/stitch_echo_application_desktop_electron/` : (1) onboarding (Google sign-in + option « sans compte ») avec morphing via classes `body.view-onboarding` / `body.view-app`, (2) shell app avec sidenav (History, Devices, Favorites, Security, Settings) et routing client, (3) historique Material 3 avec recherche, filtres par type, liste + footer (status + count + plan), (4) settings avec onglets verticaux, toggles animés, kbd chip, segmented theme, cartes appareils. Tailwind remplacé par un CSS custom respectant les tokens M3 pour rester compatible CSP `script-src 'self'`. Titlebar OS-aware : boutons personnalisés masqués sur macOS (traffic lights natifs via `hiddenInset`, padding-left 78px), boutons custom sur Windows/Linux. `tray.js` différencié : macOS utilise une icône template sans click-toggle, Windows 11 gère left-click toggle + right-click menu, Linux single-click. Le tray envoie `nav:route` au renderer pour basculer directement sur Historique ou Paramètres.
**Fichiers clés:** `desktop/src/renderer/{index.html,styles.css,app.js}`, `desktop/src/preload/index.js`, `desktop/src/main/{index.js,tray.js}`
**Statut:** done