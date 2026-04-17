# Echo Desktop — Electron

Application de sync presse-papiers pour Windows / macOS / Linux.

## Démarrage

```bash
npm install
npm start              # dev
npm run build:mac      # build dmg + zip
npm run build:win      # NSIS + portable
npm run build:linux    # AppImage + deb
```

## Structure

```
src/
├── main/
│   ├── index.js          # Point d'entrée Electron
│   ├── clipboard.js      # Surveillance presse-papier (500ms polling)
│   ├── encryption.js     # AES-256-GCM (clé persistée via electron-store)
│   ├── websocket.js      # Client Socket.io
│   ├── store.js          # electron-store (historique + token + clé)
│   └── tray.js           # System tray
├── preload/
│   └── index.js          # Bridge contextIsolation → renderer
└── renderer/
    ├── index.html        # UI historique
    ├── styles.css
    └── app.js
assets/
└── tray-icon.png         # À fournir
```

## Flux

1. `startClipboardWatcher` polle `clipboard.readText/readImage` toutes les 500ms.
2. Chaque nouveauté est chiffrée AES-256-GCM puis émise via `clipboard:push`.
3. `onClipboardReceived` reçoit les items distants, les déchiffre et les replace dans le presse-papiers système.

## Variables d'environnement

- `ECHO_WS_URL` — URL du backend (défaut `http://localhost:3000`).
