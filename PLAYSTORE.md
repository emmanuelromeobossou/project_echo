# Echo — Fiche Google Play Console

Référence exhaustive de toutes les valeurs à saisir dans la Play Console pour soumettre Echo. Coche chaque section au fur et à mesure. Les champs marqués 🔴 sont obligatoires pour publier.

**Package name** : `io.echo.echo`
**Version initiale** : `1.0.0` (versionCode `1`)

---

## 0. Pré-requis avant de créer l'app

| Item | État attendu |
|---|---|
| Compte Google Play Console payé (25 $ une fois) | ✅ |
| Identité vérifiée (passport scan ou courrier postal) | ✅ |
| Privacy policy hébergée publiquement | URL HTTPS stable |
| Upload keystore créé localement | Jamais perdu |
| AAB signé prêt à l'upload | Via `flutter build appbundle --release` |
| Icône 512×512 PNG | 32-bit, sans alpha |
| Feature graphic 1024×500 PNG/JPEG | Sans texte superposé au logo Google |
| 4+ screenshots 1080×1920 (portrait) | JPEG/PNG 24-bit |

---

## 1. Create app (écran initial)

| Champ | Valeur |
|---|---|
| **App name** 🔴 | `Echo — Universal Clipboard` (27/30 car.) |
| **Default language** 🔴 | `French (France) – fr-FR` |
| **App or game** 🔴 | App |
| **Free or paid** 🔴 | Free |
| **Declaration — Developer Program Policies** 🔴 | ☑ |
| **Declaration — US export laws** 🔴 | ☑ |

---

## 2. Main store listing

### 2.1 App details

| Champ | Limite | Valeur |
|---|---|---|
| **App name** 🔴 | 30 | `Echo — Universal Clipboard` |
| **Short description** 🔴 | 80 | `Synchronisez votre presse-papiers entre Mac, Windows, Linux, iPhone et Android.` (79 car.) |

### 2.2 Full description 🔴 (4000 caractères max)

Copier-coller tel quel :

```
Echo synchronise votre presse-papiers sur tous vos appareils en temps réel, avec un chiffrement de bout en bout.

Copiez sur votre Mac → collez sur votre téléphone. Partagez une image entre Windows et iPhone. Retrouvez n'importe quel lien copié il y a deux heures depuis votre tablette.

━━━━━━━━━━━━━━━━━━━━━━━━━━━
FONCTIONNALITÉS PRINCIPALES
━━━━━━━━━━━━━━━━━━━━━━━━━━━

• Synchronisation temps réel entre iOS, Android, macOS, Windows et Linux
• Chiffrement AES-256-GCM de bout en bout — votre clé ne quitte jamais vos appareils
• Historique consultable avec recherche et filtres par type (texte, liens, images, fichiers)
• Favoris pour épingler les éléments importants
• Widget écran d'accueil pour pousser rapidement le presse-papiers actuel
• Support images et fichiers, pas uniquement du texte
• Mode hors ligne : Echo conserve votre historique local même sans réseau

━━━━━━━━━━━━━━━━━━━━━━━━━━━
CONFIDENTIALITÉ
━━━━━━━━━━━━━━━━━━━━━━━━━━━

Echo est conçu autour de la confidentialité :

• Chiffrement end-to-end : vos données sont chiffrées sur votre appareil AVANT envoi
• Clé de chiffrement stockée uniquement sur vos appareils (Keychain iOS / Keystore Android)
• Serveur Echo zero-knowledge : même nous ne pouvons pas lire vos données
• Aucune télémétrie, aucun pistage, aucune publicité
• Aucune donnée vendue ni partagée avec des tiers
• Vous pouvez supprimer toutes vos données à tout moment depuis l'application

━━━━━━━━━━━━━━━━━━━━━━━━━━━
COMMENT ECHO UTILISE LE PRESSE-PAPIERS
━━━━━━━━━━━━━━━━━━━━━━━━━━━

Echo ne lit le presse-papiers QUE lorsque vous interagissez activement avec l'application ou appuyez sur le widget. Android 10 et ultérieur empêchent les applications tierces de lire le presse-papiers en arrière-plan — Echo respecte strictement cette politique. Les données lues sont immédiatement chiffrées avant toute transmission.

━━━━━━━━━━━━━━━━━━━━━━━━━━━
APPAREILS COMPATIBLES
━━━━━━━━━━━━━━━━━━━━━━━━━━━

• Android 10 et supérieur
• iOS 15 et supérieur
• macOS 12 et supérieur
• Windows 10 et 11
• Ubuntu 20.04 et supérieur, Debian, Fedora

━━━━━━━━━━━━━━━━━━━━━━━━━━━
GRATUIT
━━━━━━━━━━━━━━━━━━━━━━━━━━━

Toutes les fonctionnalités sont gratuites. Un plan Pro optionnel sera proposé plus tard pour les usages intensifs (historique étendu, sync prioritaire). L'usage standard reste gratuit à vie.

Site web : https://github.com/emmanuelromeobossou/echo-releases
```

### 2.3 Graphics 🔴

| Asset | Format | Taille pixel | Notes |
|---|---|---|---|
| **App icon** | PNG 32-bit | 512 × 512 | Sans alpha, sans arrondi (Play ajoute lui-même les coins) |
| **Feature graphic** | PNG/JPEG | 1024 × 500 | Pas de petit texte, évite les bords car certains thèmes rognent |
| **Phone screenshots** (≥ 2, max 8) | PNG/JPEG 24-bit | 1080 × 1920 portrait recommandé | Montre : onboarding, historique, détail item, settings, widget |
| **7-inch tablet** (optionnel mais +visibilité) | PNG/JPEG | 1200 × 1920 | |
| **10-inch tablet** (optionnel) | PNG/JPEG | 1800 × 2560 | |
| **Promo video** (optionnel, YouTube) | URL YouTube | — | 30 s max, paysage |

Suggestions de 4 screenshots à faire :
1. Écran d'accueil / historique avec 5-6 items mixtes (texte, lien, image)
2. Détail d'un item image, chiffré
3. Widget sur homescreen
4. Écran Devices montrant tes 3 appareils connectés

---

## 3. Store settings

| Champ | Valeur |
|---|---|
| **App category** 🔴 | `Productivity` |
| **Tags** (jusqu'à 5) | `Productivity`, `Tools`, `File Manager`, `Note Taking`, `Workflow` |
| **Email** 🔴 | `emmanuelromeobossou@gmail.com` |
| **Phone** | (laisser vide) |
| **Website** | `https://github.com/emmanuelromeobossou/echo-releases` |
| **External marketing** | `No` (Play ne peut pas utiliser l'app dans ses propres campagnes auto) |

---

## 4. App content (toutes les sections ci-dessous sont obligatoires)

### 4.1 Privacy policy 🔴

URL HTTPS publique requise. Solutions :

| Option | URL type | Effort |
|---|---|---|
| **GitHub Pages** sur `echo-releases` | `https://emmanuelromeobossou.github.io/echo-releases/privacy.html` | Faible |
| **Site web propre** | `https://echo.app/privacy` | Quand le site sera live |
| **Générateur FreePrivacyPolicy** | leur URL | Très faible |

Minimum légal à couvrir :
- Types de données collectées (email, device ID, contenu chiffré du presse-papiers)
- Finalité de chaque donnée
- Durée de conservation
- Droits RGPD (accès, rectification, suppression, portabilité)
- Base légale (consentement, exécution du contrat)
- Email de contact DPO
- Date de dernière mise à jour

### 4.2 Ads 🔴

| Champ | Valeur |
|---|---|
| **Does your app contain ads?** | `No` |

### 4.3 App access 🔴

Echo nécessite un compte (email + code OTP). Il faut fournir des credentials de test :

| Champ | Valeur |
|---|---|
| **All functionality is available without restrictions** | ❌ |
| **All or some functionality is restricted** | ☑ |
| **Instructions** | "Echo nécessite un compte email pour synchroniser. Utilisez l'adresse `reviewer@echo.app`. Un code à 6 chiffres sera envoyé à `claudedevmelcary@gmail.com` (boîte réception partagée pour la review). Saisissez le code dans l'écran d'onboarding pour accéder à toutes les fonctionnalités." |
| **Username** | `reviewer@echo.app` |
| **Password** | (laisser vide — on utilise OTP par email, pas password) |

**IMPORTANT** : crée `reviewer@echo.app` comme alias mail qui forwarde vers une boîte que tu contrôles, et teste que le reviewer peut effectivement recevoir le code.

### 4.4 Content rating 🔴

Remplis le questionnaire IARC. Pour Echo :

| Question | Réponse |
|---|---|
| Category | `Utility, Productivity, Communication, or Other` |
| Violence | `No` |
| Sexuality | `No` |
| Language (profanity) | `No` |
| Controlled substances | `No` |
| Gambling | `No` |
| User-generated content | `No` (Echo ne partage pas de contenu entre utilisateurs, uniquement entre tes propres appareils) |
| Social features | `No` |
| Location sharing | `No` |
| Personal info sharing | `No` |
| Digital purchases | `No` |
| Miscellaneous | `No` |

Résultat attendu : **Everyone** ou **3+** selon la région.

### 4.5 Target audience 🔴

| Champ | Valeur |
|---|---|
| **Target age groups** | `18 and over` uniquement |
| **Does your app appeal to children?** | `No` |

(Choisir 18+ évite COPPA/Families policy qui ont des règles beaucoup plus strictes.)

### 4.6 News apps 🔴

| Champ | Valeur |
|---|---|
| **Is your app a news app?** | `No` |

### 4.7 COVID-19 contact tracing 🔴

| Champ | Valeur |
|---|---|
| **Does your app provide COVID-19 contact tracing?** | `No` |

### 4.8 Data safety 🔴

C'est la section la plus scrutée. Remplis chaque data type un par un.

#### Overview

| Question | Réponse |
|---|---|
| **Does your app collect or share any of the required user data types?** | `Yes` |
| **Is all of the user data collected by your app encrypted in transit?** | `Yes` |
| **Do you provide a way for users to request that their data is deleted?** | `Yes` (rotation de clé + `/api/account/delete`) |
| **Has your app been independently reviewed against a global security standard?** | `No` (laisser, sauf si audit réalisé) |

#### Data types déclarés

**1. Personal info → Email address**

| Sous-champ | Valeur |
|---|---|
| Collected | ✅ Yes |
| Shared | ❌ No |
| Optional | ❌ Required (email requis pour créer un compte) |
| Purpose | `Account management`, `App functionality` |

**2. App activity → Other user-generated content**

(Couvre le contenu du presse-papiers.)

| Sous-champ | Valeur |
|---|---|
| Collected | ✅ Yes |
| Shared | ❌ No |
| Optional | ❌ Required (c'est le cœur de l'app) |
| Purpose | `App functionality` |
| **Encryption** | ✅ Encrypted in transit ET encrypted at rest (AES-256-GCM, clé sur device) |

**3. Device or other IDs**

(Device fingerprint via `device_info_plus`.)

| Sous-champ | Valeur |
|---|---|
| Collected | ✅ Yes |
| Shared | ❌ No |
| Optional | ❌ Required (pour identifier les sessions par appareil) |
| Purpose | `App functionality`, `Account management` |

**4. Files and docs → Photos, Files or docs**

(Si l'utilisateur copie une image / un fichier.)

| Sous-champ | Valeur |
|---|---|
| Collected | ✅ Yes |
| Shared | ❌ No |
| Optional | ❌ Required |
| Purpose | `App functionality` |
| **Encryption** | ✅ Encrypted in transit et at rest |

**5. Messages → Other in-app messages**

(Si l'utilisateur copie du texte qui pourrait être un message.)

| Sous-champ | Valeur |
|---|---|
| Collected | ✅ Yes |
| Shared | ❌ No |
| Optional | ❌ Required |
| Purpose | `App functionality` |
| **Encryption** | ✅ Encrypted in transit et at rest |

**NE PAS déclarer** (Echo ne les collecte pas) :
- Location
- Personal info → Name, Phone, Address
- Financial info
- Health
- Contacts
- Calendar
- Audio/Voice recordings
- Web browsing
- App info / performance / diagnostics (sauf si tu ajoutes du crash reporting plus tard)

### 4.9 Government apps 🔴

| Champ | Valeur |
|---|---|
| **Is your app associated with or developed on behalf of a government?** | `No` |

### 4.10 Financial features 🔴

| Champ | Valeur |
|---|---|
| **Does your app contain financial features?** | `No` |

### 4.11 Health 🔴

| Champ | Valeur |
|---|---|
| **Does your app collect health information?** | `No` |

---

## 5. Policy-sensitive permissions declarations

Play te demande une justification pour chaque permission "sensible" que tu utilises. Voici les tiennes :

### 5.1 `FOREGROUND_SERVICE_DATA_SYNC`

| Champ | Réponse |
|---|---|
| **Core purpose** | `Keep clipboard sync connection alive while Echo is backgrounded so items sent from another device arrive without delay.` |
| **User benefit** | `Without this, clipboard items from other devices would be lost while the app is minimized.` |
| **Alternative considered** | `WorkManager was evaluated but its 15-minute minimum interval is incompatible with realtime clipboard sync.` |

### 5.2 `RECEIVE_BOOT_COMPLETED`

| Champ | Réponse |
|---|---|
| **Core purpose** | `Resume the clipboard sync foreground service after the user reboots the device.` |
| **User benefit** | `Without this, users would have to manually reopen Echo after every reboot to resume syncing.` |

### 5.3 `POST_NOTIFICATIONS`

Pas de déclaration longue nécessaire, mais Android 13+ exige un runtime prompt. Assure-toi que l'app le demande au moment où l'utilisateur s'y attend (pas au démarrage à froid).

---

## 6. Target API level 🔴

| Champ | Valeur attendue |
|---|---|
| **Target API level** | 35 (Android 15) — requis pour les nouvelles apps depuis août 2025 |
| **Min SDK** | 29 (Android 10) — aligne sur ta description |

Si tu constates que Flutter utilise une valeur < 35 : upgrade Flutter ou surcharge explicitement dans `android/app/build.gradle.kts`.

---

## 7. App signing 🔴

| Champ | Valeur |
|---|---|
| **Play App Signing** | ☑ Enabled (Google gère la clé d'app, tu gères la clé d'upload) |
| **Upload keystore** | Ton keystore local `.jks` généré par `keytool` |
| **Upload certificate** | Play te demandera l'empreinte SHA-256 au premier upload |

---

## 8. Pricing & distribution

| Champ | Valeur |
|---|---|
| **Countries/regions** | `All countries and regions` (ou restreins si tu ne peux pas fournir support multilingue) |
| **Device categories** | ☑ Phone · ☑ Tablet · ☑ Chromebook · ☐ Wear OS · ☐ Android TV · ☐ Android Auto |
| **Contains ads** | `No` |
| **In-app purchases** | `No` (pour l'instant — à changer quand plan Pro live) |
| **User programs** | Aucun (Play for Families / Education non applicables) |

---

## 9. Release workflow recommandé

### 9.1 Internal testing (< 100 testeurs, review très rapide)

| Champ | Valeur |
|---|---|
| **Release name** | `1.0.0 — internal` |
| **Release notes (en-US)** | `First internal build. Core clipboard sync + E2E encryption.` |
| **Release notes (fr-FR)** | `Première version interne. Sync presse-papiers + chiffrement de bout en bout.` |
| **Testers list** | `claudedevmelcary@gmail.com`, `emmanuelromeobossou@gmail.com`, 2-3 amis |

→ Upload l'AAB, promeus vers Internal testing, installe sur un téléphone de test, vérifie le flow end-to-end.

### 9.2 Closed testing (optionnel, 100-1000 testeurs)

Skip sauf si tu veux un vrai beta program avant prod.

### 9.3 Production

Une fois l'internal testing validé, promeus vers production via "Create new release" → "Promote from Internal". Review Google : 1-7 jours première fois, < 24 h ensuite.

Release notes production (à rédiger à chaque version) :

```
Version 1.0.0

• Synchronisation temps réel entre iOS, Android, macOS, Windows et Linux
• Chiffrement de bout en bout AES-256-GCM
• Historique, favoris, filtres
• Widget écran d'accueil
```

---

## 10. Checklist récap (à cocher avant "Review release")

Store presence :
- [ ] App name < 30 car.
- [ ] Short description < 80 car.
- [ ] Full description rédigée (voir §2.2)
- [ ] Icône 512×512 uploadée
- [ ] Feature graphic 1024×500 uploadée
- [ ] Au moins 2 screenshots phone uploadés (idéalement 4-8)
- [ ] Category = Productivity
- [ ] 5 tags sélectionnés
- [ ] Contact email renseigné

App content :
- [ ] Privacy policy URL en ligne et accessible
- [ ] Ads = No
- [ ] App access : credentials reviewer fournis
- [ ] Content rating IARC complété
- [ ] Target audience = 18+
- [ ] News = No
- [ ] COVID = No
- [ ] Data safety complet (voir §4.8)
- [ ] Government = No
- [ ] Financial = No
- [ ] Health = No

Permissions & policy :
- [ ] FOREGROUND_SERVICE_DATA_SYNC justifié
- [ ] RECEIVE_BOOT_COMPLETED justifié
- [ ] POST_NOTIFICATIONS demandé au runtime dans l'app

Build & signing :
- [ ] Upload keystore créé et sauvegardé hors du repo
- [ ] `key.properties` rempli (non commité)
- [ ] `build.gradle.kts` configuré pour release signing
- [ ] `minSdk = 29`, `targetSdk = 35`
- [ ] `allowBackup="false"` + `dataExtractionRules` + `fullBackupContent`
- [ ] R8/ProGuard activé (optionnel mais recommandé)
- [ ] `flutter build appbundle --release` produit un AAB
- [ ] AAB uploadé sur Internal testing
- [ ] Signature SHA-256 renseignée dans Play App Signing

---

## 11. Contacts de support à renseigner

| Champ | Valeur |
|---|---|
| **Developer name** | `Emmanuel Roméo Bossou` |
| **Support email** | `emmanuelromeobossou@gmail.com` |
| **Support URL** | `https://github.com/emmanuelromeobossou/echo-releases/issues` |
| **Developer address** | (Play exige une adresse physique visible publiquement sur la fiche — utilise une adresse pro, pas ton domicile si tu veux rester discret) |

---

## 12. Après publication

- Surveille l'onglet **Policy status** hebdomadairement — Google peut flag des violations a posteriori
- Active **Crashlytics ou Sentry** côté code et mets à jour Data safety pour déclarer la collecte de diagnostics
- Réponds aux **reviews utilisateurs** dans les 3 jours (impact sur le classement)
- Pour chaque update : incrémente `versionCode` (obligatoire) et `versionName` (lisible humain)

---

*Dernière mise à jour : 2026-04-23*
