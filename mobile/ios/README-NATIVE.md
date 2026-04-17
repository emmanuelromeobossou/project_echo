# Extensions iOS natives

Ces dossiers contiennent les targets iOS natifs qui doivent être **ajoutés manuellement dans Xcode** (via File → New → Target) puis pointés sur ces sources.

## Targets à créer dans Xcode

### 1. ShareExtension (Share Extension)
- **Template Xcode :** `iOS > Application Extension > Share Extension`
- **Bundle identifier :** `io.echo.app.ShareExtension`
- **Sources :** `ios/ShareExtension/ShareViewController.swift`
- **Info.plist :** `ios/ShareExtension/Info.plist`
- **Entitlements :** `ios/ShareExtension/ShareExtension.entitlements`
- **App Group :** `group.io.echo.app` (doit être configuré dans le Developer portal)

### 2. EchoWidget (Widget Extension)
- **Template Xcode :** `iOS > Application Extension > Widget Extension`
- **Bundle identifier :** `io.echo.app.EchoWidget`
- **Sources :** `ios/EchoWidget/EchoWidget.swift`
- **Info.plist :** `ios/EchoWidget/Info.plist`
- **Entitlements :** `ios/EchoWidget/EchoWidget.entitlements`

### 3. Runner (main app)
- Ajouter `ios/Runner/Runner.entitlements` dans Signing & Capabilities
- Activer l'App Group `group.io.echo.app`
- URL scheme : `echo://` pour le lien `echo://sync` du widget

## Flux de données

```
[ Share sheet iOS ]       [ Widget iOS ]
       │                        │
       ▼                        ▼
 UserDefaults (App Group group.io.echo.app)
       │
       ▼
 [ App Flutter ]
   └─ lit shared_content / shared_type au démarrage
   └─ chiffre + pousse via WebSocketService
```

Le `EncryptionService` Dart gère le chiffrement AES-256-GCM avant l'envoi au backend.

## Localisation (i18n)

Chaque target dispose de fichiers `.lproj` à ajouter dans Xcode via "Localize…" sur chaque fichier `.strings` :

- `ShareExtension/en.lproj/Localizable.strings` + `InfoPlist.strings`
- `ShareExtension/fr.lproj/Localizable.strings` + `InfoPlist.strings`
- `EchoWidget/en.lproj/Localizable.strings` + `InfoPlist.strings`
- `EchoWidget/fr.lproj/Localizable.strings` + `InfoPlist.strings`

Dans Xcode, ouvrir **Project → Info → Localizations** et ajouter **French (fr)** en plus de l'anglais, puis cocher les fichiers concernés pour chaque target. Ajouter ensuite d'autres langues via le même panneau.
