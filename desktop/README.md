# Echo Desktop — Electron

Application de sync presse-papiers pour Windows / macOS / Linux.

## Prérequis

- Node.js 20+
- `npm`
- (optionnel pour tester la sync temps réel) un backend Echo lancé en local : voir [`../backend`](../backend)

## Démarrage rapide (test)

```bash
cd desktop
npm install
npm run dev:offline     # lance l'app sans tenter de se connecter au backend
```

`dev:offline` met la variable `ECHO_OFFLINE=1` : la surveillance du presse-papiers reste active (chaque copie apparaît dans l'historique) mais aucun socket n'est ouvert vers le backend, ce qui permet de valider l'UI sans infra.

### Modes de lancement

| Commande | Effet |
|---|---|
| `npm start` | Lance l'app. Si un token est présent et non-anonyme, connecte le WebSocket sur `ECHO_WS_URL` (défaut `http://localhost:3000`). |
| `npm run dev` | Identique à `start`, mais expose le port d'inspection Node. |
| `npm run dev:offline` | Force le mode hors-ligne (pas de WebSocket). |
| `npm run reset` | Supprime le store local (`echo.json`) : utile pour retrouver l'onboarding après avoir déjà skippé. |
| `npm run build:mac/win/linux` | Build distribuable via electron-builder. |

## Parcours à tester

1. **Onboarding** — au premier lancement (ou après `npm run reset`), la vue "Bienvenue sur Echo" s'affiche. Deux CTA :
   - **Se connecter avec Google** → sauvegarde un token de dev (`dev-token`) et tente la connexion WebSocket.
   - **Continuer sans compte** → sauvegarde le token `anonymous`, pas de WebSocket.
2. **Historique** — copiez du texte / une URL / une image dans n'importe quelle app ; l'entrée apparaît dans la liste (polling 500ms, chiffrement AES-256-GCM, preview déchiffrée côté renderer).
3. **Recherche / filtres** — testez la barre de recherche et les filtres (All / Text / Link / Image / File) en haut du panneau.
4. **Sidenav** — naviguez vers Devices, Favorites, Security, Settings : l'onglet actif suit le clic.
5. **Paramètres → Général** :
   - Toggle "Lancer au démarrage" (UI uniquement pour l'instant).
   - Raccourci global : `Cmd+Shift+V` (macOS) ou `Ctrl+Shift+V` (Windows/Linux) ouvre la fenêtre et bascule sur Historique.
   - Thème segmenté (UI).
   - **Langue** : commute fr ↔ en ; l'UI bascule instantanément, le menu tray aussi, la préférence est persistée dans `echo.json`.
6. **Tray** :
   - **macOS** — icône template dans la menubar : clic ouvre le menu natif (Ouvrir l'historique / Pause sync / Paramètres / Quitter).
   - **Windows 11** — clic gauche toggle la fenêtre près du tray, clic droit ouvre le menu.
   - **Linux** — clic simple ouvre la fenêtre.
7. **Titlebar** :
   - **macOS** : traffic lights natifs, aucun bouton custom (titre en hiddenInset).
   - **Windows / Linux** : boutons personnalisés `— ▢ ×`.

## Test avec backend

1. Dans un terminal : `cd ../backend && npm install && npm run dev` (cf. backend README).
2. Dans un autre terminal : `cd desktop && npm start`.
3. Cliquez "Se connecter avec Google" dans l'onboarding (pas de vrai OAuth en dev : sauvegarde un token factice). Le log `[ws] connected` doit apparaître dans la console Electron.
4. Sur un second appareil (ou un second binding), copiez quelque chose : l'item arrive via `clipboard:receive`, est déchiffré et remis dans le presse-papiers système.

## Variables d'environnement

- `ECHO_WS_URL` — URL du backend (défaut `http://localhost:3000`).
- `ECHO_OFFLINE` — si `1`, pas de WebSocket (utile pour les tests UI).

## Structure

```
src/
├── main/
│   ├── index.js          # Bootstrap Electron + IPC + orchestration sync
│   ├── clipboard.js      # Surveillance presse-papier (500ms polling, AES-256-GCM)
│   ├── encryption.js     # AES-256-GCM (clé persistée via electron-store)
│   ├── websocket.js      # Client Socket.io
│   ├── store.js          # electron-store (historique + token + clé + locale)
│   ├── tray.js           # Tray OS-aware (macOS / win32 / linux)
│   └── i18n.js           # Helper i18n main process (fr + en, extensible)
├── preload/
│   └── index.js          # Bridge contextIsolation → renderer (echo.*, echo.i18n.*)
└── renderer/
    ├── index.html        # Shell : onboarding + app (sidenav + routes)
    ├── styles.css        # Material 3 tokens custom
    ├── app.js            # Logique UI + routing client + filtres
    ├── i18n.js           # Helper i18n renderer (data-i18n attr)
    └── i18n/             # Catalogues fr.json / en.json
assets/
├── tray-iconTemplate.png # macOS (monochrome, template image)
├── tray-icon.png         # Windows / Linux / fallback
└── tray-icon@2x.png      # Retina
```

## Dépannage

- **Rien ne s'affiche au lancement** → vérifier la console : `did-fail-load` indique un souci de CSP ou de chemin. Le renderer est chargé via `file://`, les assets doivent être dans `src/renderer/`.
- **Tray absent sur macOS** → un PNG template vide rend l'icône invisible. `npm install` doit copier les assets ; sinon régénérer via le snippet Node dans [assets/](assets/).
- **Icônes Material non affichées** → la CSP autorise `https://fonts.gstatic.com`. Sans réseau, les icônes s'affichent comme texte (le label reste lisible).
- **L'onboarding ne revient pas** → l'app stocke le token ; utiliser `npm run reset` pour purger.
