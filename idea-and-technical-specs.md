# Echo — Spécifications Techniques Complètes

> Outil de synchronisation universelle du presse-papiers entre tous les périphériques (iOS, Android, Windows, macOS, Linux) en temps réel.

---

## Table des matières

1. [Vue d'ensemble](#1-vue-densemble)
2. [Architecture globale](#2-architecture-globale)
3. [Backend — Node.js](#3-backend--nodejs)
4. [Desktop — Electron](#4-desktop--electron)
5. [Mobile — Flutter](#5-mobile--flutter)
6. [iOS — Extensions natives Swift](#6-ios--extensions-natives-swift)
7. [Android — Service background Kotlin](#7-android--service-background-kotlin)
8. [Sécurité & Chiffrement E2E](#8-sécurité--chiffrement-e2e)
9. [Modèle de données](#9-modèle-de-données)
10. [Infrastructure & Déploiement](#10-infrastructure--déploiement)
11. [Plan de développement](#11-plan-de-développement)
12. [Modèle économique](#12-modèle-économique)

---

## 1. Vue d'ensemble

### Problème résolu

Aucune solution existante ne couvre simultanément :
- Tous les OS (iOS, Android, Windows, macOS, Linux)
- Tous les types de médias (texte, image, audio, vidéo, fichier, lien)
- En temps réel (< 1 seconde)
- Avec chiffrement de bout en bout

### Fonctionnalités principales

| Fonctionnalité | Description |
|---|---|
| **Sync temps réel** | Copie disponible sur tous les devices en < 1s |
| **Multi-média** | Texte, liens, images, audio, vidéo, fichiers |
| **Chiffrement E2E** | Le serveur ne voit que des données chiffrées |
| **Historique** | 50 derniers éléments copiés |
| **Multi-compte** | Plusieurs appareils par compte |
| **TTL automatique** | Contenu supprimé après 24h (configurable) |
| **Mode hors-ligne** | File d'attente locale si pas de connexion |

---

## 2. Architecture globale

### Schéma d'architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENTS                                   │
│                                                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │  Flutter  │  │  Flutter  │  │ Electron │  │ Electron │       │
│  │   iOS    │  │  Android  │  │ Windows  │  │  macOS   │       │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘       │
│       │              │              │              │              │
└───────┼──────────────┼──────────────┼──────────────┼────────────┘
        │              │              │              │
        └──────────────┴──────┬───────┴──────────────┘
                               │ WSS (WebSocket Secure)
                               │
┌──────────────────────────────▼──────────────────────────────────┐
│                        BACKEND (Node.js)                         │
│                                                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │  WebSocket  │  │  REST API   │  │    Auth     │            │
│  │   Server    │  │  (Express)  │  │ JWT+OAuth2  │            │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘            │
│         │                │                │                     │
│  ┌──────▼──────┐  ┌──────▼──────┐  ┌──────▼──────┐            │
│  │    Redis    │  │   MinIO/S3  │  │  PostgreSQL │            │
│  │ (temps réel)│  │  (fichiers) │  │ (utilisateurs)│           │
│  └─────────────┘  └─────────────┘  └─────────────┘            │
└─────────────────────────────────────────────────────────────────┘
```

### Stack technique

| Composant | Technologie | Rôle |
|---|---|---|
| **Mobile** | Flutter 3.x | iOS + Android |
| **Desktop** | Electron 28+ | Windows + macOS + Linux |
| **Backend** | Node.js 20 + Express | API + WebSocket |
| **Temps réel** | Socket.io | WebSocket bidirectionnel |
| **Cache** | Redis 7 | Sessions + file d'attente |
| **Fichiers** | MinIO / AWS S3 | Stockage médias |
| **Base de données** | PostgreSQL 16 | Utilisateurs + historique |
| **Auth** | JWT + OAuth2 | Google, Apple |
| **Chiffrement** | AES-256-GCM | E2E |

### Structure du monorepo

```
echo/
├── backend/                    # Serveur Node.js
│   ├── src/
│   │   ├── websocket/
│   │   ├── api/
│   │   ├── storage/
│   │   └── auth/
│   ├── package.json
│   └── docker-compose.yml
│
├── mobile/                     # Flutter (iOS + Android)
│   ├── lib/
│   │   ├── core/
│   │   ├── features/
│   │   └── platforms/
│   ├── ios/
│   │   ├── ShareExtension/     # Swift
│   │   └── EchoWidget/     # Swift
│   ├── android/
│   │   └── app/src/main/kotlin/
│   └── pubspec.yaml
│
├── desktop/                    # Electron
│   ├── src/
│   │   ├── main/
│   │   │   ├── clipboard.js
│   │   │   ├── tray.js
│   │   │   └── websocket.js
│   │   └── renderer/
│   │       ├── index.html
│   │       ├── app.js
│   │       └── styles.css
│   └── package.json
│
└── shared/                     # Code partagé
    ├── encryption.js
    ├── models.js
    └── constants.js
```

---

## 3. Backend — Node.js

### Structure détaillée

```
backend/src/
├── server.js                   # Point d'entrée
├── websocket/
│   ├── index.js                # Serveur Socket.io
│   ├── handlers/
│   │   ├── clipboard.handler.js
│   │   ├── device.handler.js
│   │   └── sync.handler.js
│   └── middleware/
│       ├── auth.middleware.js
│       └── rateLimit.middleware.js
├── api/
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── clipboard.routes.js
│   │   ├── device.routes.js
│   │   └── upload.routes.js
│   └── controllers/
├── storage/
│   ├── redis.js
│   ├── s3.js
│   └── postgres.js
└── auth/
    ├── jwt.js
    ├── google.js
    └── apple.js
```

### Serveur WebSocket principal

```javascript
// backend/src/server.js
const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const redis = require('./storage/redis');

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.ALLOWED_ORIGINS?.split(',') },
  maxHttpBufferSize: 10e6 // 10MB max par message
});

// Middleware auth WebSocket
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;
  const user = await verifyJWT(token);
  if (!user) return next(new Error('Unauthorized'));
  socket.user = user;
  next();
});

io.on('connection', (socket) => {
  const { userId, deviceId } = socket.user;

  // Rejoindre la room utilisateur
  socket.join(`user:${userId}`);

  // Recevoir un élément du presse-papier
  socket.on('clipboard:push', async (data) => {
    const item = {
      id: generateId(),
      userId,
      deviceId,
      type: data.type,           // text | image | audio | video | file | url
      content: data.content,     // Chiffré côté client
      metadata: data.metadata,
      timestamp: Date.now(),
      ttl: 86400                 // 24h
    };

    // Stocker dans Redis
    await redis.setex(
      `clip:${item.id}`,
      item.ttl,
      JSON.stringify(item)
    );

    // Ajouter à l'historique Redis
    await redis.lpush(`history:${userId}`, item.id);
    await redis.ltrim(`history:${userId}`, 0, 49); // Garder 50 éléments

    // Diffuser à tous les autres devices de l'utilisateur
    socket.to(`user:${userId}`).emit('clipboard:receive', item);
  });

  // Demander l'historique
  socket.on('clipboard:history', async (callback) => {
    const ids = await redis.lrange(`history:${userId}`, 0, 49);
    const items = await Promise.all(
      ids.map(id => redis.get(`clip:${id}`).then(JSON.parse))
    );
    callback(items.filter(Boolean));
  });

  socket.on('disconnect', () => {
    console.log(`Device ${deviceId} disconnected`);
  });
});

httpServer.listen(process.env.PORT || 3000);
```

### API REST — Upload de fichiers

```javascript
// backend/src/api/routes/upload.routes.js
const multer = require('multer');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

const s3 = new S3Client({ endpoint: process.env.S3_ENDPOINT });
const upload = multer({ limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB max

router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
  const { file } = req;
  const key = `clips/${req.user.userId}/${Date.now()}-${file.originalname}`;

  await s3.send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
    Expires: new Date(Date.now() + 86400 * 1000) // 24h
  }));

  const url = `${process.env.S3_PUBLIC_URL}/${key}`;
  res.json({ url, key, type: file.mimetype });
});
```

### Variables d'environnement Backend

```env
# .env
PORT=3000
NODE_ENV=production

# JWT
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d

# Redis
REDIS_URL=redis://localhost:6379

# PostgreSQL
DATABASE_URL=postgresql://user:password@localhost:5432/echo

# S3 / MinIO
S3_ENDPOINT=http://localhost:9000
S3_BUCKET=echo
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_PUBLIC_URL=https://files.echo.io

# OAuth
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
APPLE_CLIENT_ID=xxx
APPLE_TEAM_ID=xxx

# CORS
ALLOWED_ORIGINS=https://app.echo.io,echo://app
```

### docker-compose.yml Backend

```yaml
version: '3.8'
services:
  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    depends_on:
      - redis
      - postgres
      - minio

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

  postgres:
    image: postgres:16
    environment:
      POSTGRES_DB: echo
      POSTGRES_USER: echo
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data

  minio:
    image: minio/minio
    command: server /data --console-address ":9001"
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - minio_data:/data

volumes:
  redis_data:
  postgres_data:
  minio_data:
```

---

## 4. Desktop — Electron

### Structure détaillée

```
desktop/src/
├── main/
│   ├── index.js                # Point d'entrée Electron
│   ├── clipboard.js            # Surveillance presse-papier
│   ├── tray.js                 # Icône System Tray
│   ├── websocket.js            # Client WebSocket
│   ├── encryption.js           # Chiffrement local
│   └── store.js                # Stockage local (electron-store)
└── renderer/
    ├── index.html              # Interface principale
    ├── history.html            # Historique presse-papier
    ├── settings.html           # Paramètres
    └── js/
        ├── app.js
        └── api.js
```

### Process principal Electron

```javascript
// desktop/src/main/index.js
const { app, BrowserWindow, clipboard, nativeImage } = require('electron');
const { setupTray } = require('./tray');
const { startClipboardWatcher } = require('./clipboard');
const { connectWebSocket } = require('./websocket');

let mainWindow;

app.whenReady().then(async () => {
  // Fenêtre principale (cachée au démarrage)
  mainWindow = new BrowserWindow({
    width: 400,
    height: 600,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // System Tray
  setupTray(mainWindow);

  // Connexion WebSocket au backend
  await connectWebSocket();

  // Démarrer la surveillance du presse-papier
  startClipboardWatcher();
});
```

### Surveillance du presse-papier

```javascript
// desktop/src/main/clipboard.js
const { clipboard, nativeImage } = require('electron');
const { sendToServer } = require('./websocket');
const { encrypt } = require('./encryption');

let lastText = '';
let lastImageHash = '';

function startClipboardWatcher() {
  setInterval(async () => {
    // Vérifier texte
    const currentText = clipboard.readText();
    if (currentText && currentText !== lastText) {
      lastText = currentText;
      await handleNewClipboardItem({
        type: isUrl(currentText) ? 'url' : 'text',
        content: encrypt(currentText)
      });
    }

    // Vérifier image
    const image = clipboard.readImage();
    if (!image.isEmpty()) {
      const hash = hashImage(image);
      if (hash !== lastImageHash) {
        lastImageHash = hash;
        const base64 = image.toDataURL();
        await handleNewClipboardItem({
          type: 'image',
          content: encrypt(base64),
          metadata: { width: image.getSize().width, height: image.getSize().height }
        });
      }
    }
  }, 500); // Vérification toutes les 500ms
}

async function handleNewClipboardItem(item) {
  // Envoyer au serveur via WebSocket
  sendToServer('clipboard:push', item);

  // Stocker localement dans l'historique
  addToLocalHistory(item);
}

// Recevoir un élément des autres devices
function onClipboardReceived(item) {
  const decrypted = decrypt(item.content);

  if (item.type === 'text' || item.type === 'url') {
    clipboard.writeText(decrypted);
    lastText = decrypted; // Éviter de re-envoyer
  } else if (item.type === 'image') {
    const image = nativeImage.createFromDataURL(decrypted);
    clipboard.writeImage(image);
    lastImageHash = hashImage(image);
  }

  // Notification desktop
  showNotification(item);
}

module.exports = { startClipboardWatcher, onClipboardReceived };
```

### System Tray

```javascript
// desktop/src/main/tray.js
const { Tray, Menu, nativeImage } = require('electron');
const path = require('path');

let tray;

function setupTray(mainWindow) {
  tray = new Tray(path.join(__dirname, 'assets/tray-icon.png'));

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Echo', enabled: false },
    { type: 'separator' },
    { label: 'Ouvrir l\'historique', click: () => mainWindow.show() },
    { label: 'Pause synchronisation', type: 'checkbox', checked: false,
      click: (item) => toggleSync(item.checked) },
    { type: 'separator' },
    { label: 'Paramètres', click: () => openSettings() },
    { label: 'Quitter', click: () => app.quit() }
  ]);

  tray.setToolTip('Echo — Synchronisé');
  tray.setContextMenu(contextMenu);

  // Clic sur l'icône → ouvrir historique
  tray.on('click', () => mainWindow.show());
}

module.exports = { setupTray };
```

### package.json Desktop

```json
{
  "name": "echo-desktop",
  "version": "1.0.0",
  "main": "src/main/index.js",
  "scripts": {
    "start": "electron .",
    "build:win": "electron-builder --win",
    "build:mac": "electron-builder --mac",
    "build:linux": "electron-builder --linux"
  },
  "dependencies": {
    "electron-store": "^8.1.0",
    "socket.io-client": "^4.7.0",
    "node-machine-id": "^1.1.12",
    "crypto-js": "^4.2.0"
  },
  "devDependencies": {
    "electron": "^28.0.0",
    "electron-builder": "^24.0.0"
  },
  "build": {
    "appId": "io.echo.app",
    "productName": "Echo",
    "mac": {
      "category": "public.app-category.utilities",
      "target": ["dmg", "zip"]
    },
    "win": {
      "target": ["nsis", "portable"]
    },
    "linux": {
      "target": ["AppImage", "deb"],
      "category": "Utility"
    }
  }
}
```

---

## 5. Mobile — Flutter

### pubspec.yaml

```yaml
name: echo
description: Universal clipboard sync
version: 1.0.0+1

environment:
  sdk: '>=3.0.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter

  # Presse-papier
  clipboard: ^0.1.3
  pasteboard: ^0.2.0              # Images dans presse-papier

  # Share Extension iOS
  receive_sharing_intent: ^1.8.0

  # Widget écran d'accueil
  home_widget: ^0.4.0

  # WebSocket
  socket_io_client: ^2.0.3+1

  # Chiffrement E2E
  encrypt: ^5.0.3
  pointycastle: ^3.7.3

  # Stockage local
  hive_flutter: ^1.1.0
  flutter_secure_storage: ^9.0.0

  # Background service (Android)
  flutter_background_service: ^5.0.5

  # Notifications
  flutter_local_notifications: ^17.0.0

  # Auth
  google_sign_in: ^6.2.0
  sign_in_with_apple: ^6.1.0

  # Upload fichiers
  dio: ^5.4.0
  image_picker: ^1.0.7

  # UI
  flutter_riverpod: ^2.5.0
  go_router: ^13.0.0
```

### Architecture Flutter

```
lib/
├── main.dart
├── core/
│   ├── clipboard_service.dart       # Logique presse-papier
│   ├── websocket_service.dart       # Connexion WebSocket
│   ├── encryption_service.dart      # Chiffrement AES-256
│   ├── sync_service.dart            # Orchestration
│   └── storage_service.dart         # Hive local
├── features/
│   ├── auth/
│   │   ├── login_screen.dart
│   │   └── auth_provider.dart
│   ├── clipboard/
│   │   ├── clipboard_provider.dart
│   │   ├── history_screen.dart
│   │   └── clipboard_item_widget.dart
│   ├── devices/
│   │   ├── devices_screen.dart
│   │   └── device_provider.dart
│   └── settings/
│       └── settings_screen.dart
└── platforms/
    ├── android/
    │   └── background_service.dart
    └── ios/
        └── share_extension_handler.dart
```

### Service WebSocket Flutter

```dart
// lib/core/websocket_service.dart
import 'package:socket_io_client/socket_io_client.dart' as IO;

class WebSocketService {
  late IO.Socket socket;
  final EncryptionService _encryption;

  WebSocketService(this._encryption);

  void connect(String token) {
    socket = IO.io(
      'wss://api.echo.io',
      IO.OptionBuilder()
        .setTransports(['websocket'])
        .setAuth({'token': token})
        .enableAutoConnect()
        .enableReconnection()
        .setReconnectionDelay(1000)
        .build()
    );

    socket.on('connect', (_) => print('Connected'));
    socket.on('disconnect', (_) => print('Disconnected'));

    // Recevoir un élément des autres devices
    socket.on('clipboard:receive', (data) async {
      final item = ClipboardItem.fromJson(data);
      final decrypted = _encryption.decrypt(item.content);
      await _applyToClipboard(decrypted, item.type);
    });
  }

  void pushClipboard(ClipboardItem item) {
    final encrypted = _encryption.encrypt(item.content);
    socket.emit('clipboard:push', {
      'type': item.type,
      'content': encrypted,
      'metadata': item.metadata,
    });
  }

  Future<void> _applyToClipboard(String content, String type) async {
    if (type == 'text' || type == 'url') {
      await Clipboard.setData(ClipboardData(text: content));
    }
    // Images → géré via pasteboard
  }
}
```

### Service presse-papier Flutter

```dart
// lib/core/clipboard_service.dart
import 'package:flutter/services.dart';
import 'package:pasteboard/pasteboard.dart';

class ClipboardService {
  final WebSocketService _ws;
  String _lastText = '';

  ClipboardService(this._ws);

  void startWatching() {
    // Android : polling toutes les 500ms
    Timer.periodic(Duration(milliseconds: 500), (_) async {
      await _checkClipboard();
    });
  }

  Future<void> _checkClipboard() async {
    // Texte
    final data = await Clipboard.getData(Clipboard.kTextPlain);
    if (data?.text != null && data!.text != _lastText) {
      _lastText = data.text!;
      _ws.pushClipboard(ClipboardItem(
        type: _isUrl(data.text!) ? 'url' : 'text',
        content: data.text!,
      ));
    }

    // Image (via pasteboard)
    final imageBytes = await Pasteboard.image;
    if (imageBytes != null) {
      // Traitement image...
    }
  }

  bool _isUrl(String text) =>
    text.startsWith('http://') || text.startsWith('https://');
}
```

---

## 6. iOS — Extensions natives Swift

### Share Extension

```swift
// ios/ShareExtension/ShareViewController.swift
import UIKit
import UniformTypeIdentifiers

class ShareViewController: UIViewController {

  let appGroupId = "group.io.echo.app"

  override func viewDidLoad() {
    super.viewDidLoad()
    handleSharedContent()
  }

  func handleSharedContent() {
    guard let item = extensionContext?.inputItems.first as? NSExtensionItem,
          let attachment = item.attachments?.first else {
      extensionContext?.completeRequest(returningItems: nil)
      return
    }

    let userDefaults = UserDefaults(suiteName: appGroupId)

    if attachment.hasItemConformingToTypeIdentifier(UTType.text.identifier) {
      // Texte
      attachment.loadItem(forTypeIdentifier: UTType.text.identifier) { data, _ in
        if let text = data as? String {
          userDefaults?.set(text, forKey: "shared_content")
          userDefaults?.set("text", forKey: "shared_type")
          userDefaults?.set(Date().timeIntervalSince1970, forKey: "shared_timestamp")
          self.extensionContext?.completeRequest(returningItems: nil)
        }
      }
    } else if attachment.hasItemConformingToTypeIdentifier(UTType.image.identifier) {
      // Image
      attachment.loadItem(forTypeIdentifier: UTType.image.identifier) { data, _ in
        if let image = data as? UIImage,
           let imageData = image.jpegData(compressionQuality: 0.8) {
          userDefaults?.set(imageData, forKey: "shared_content")
          userDefaults?.set("image", forKey: "shared_type")
          self.extensionContext?.completeRequest(returningItems: nil)
        }
      }
    } else if attachment.hasItemConformingToTypeIdentifier(UTType.url.identifier) {
      // URL / Lien
      attachment.loadItem(forTypeIdentifier: UTType.url.identifier) { data, _ in
        if let url = data as? URL {
          userDefaults?.set(url.absoluteString, forKey: "shared_content")
          userDefaults?.set("url", forKey: "shared_type")
          self.extensionContext?.completeRequest(returningItems: nil)
        }
      }
    }
  }
}
```

### Widget écran d'accueil

```swift
// ios/EchoWidget/EchoWidget.swift
import WidgetKit
import SwiftUI

struct EchoEntry: TimelineEntry {
  let date: Date
  let lastItem: String
  let lastType: String
  let lastTime: String
}

struct Provider: TimelineProvider {
  let appGroupId = "group.io.echo.app"

  func getSnapshot(in context: Context, completion: @escaping (EchoEntry) -> Void) {
    completion(currentEntry())
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<EchoEntry>) -> Void) {
    let entry = currentEntry()
    let timeline = Timeline(entries: [entry], policy: .atEnd)
    completion(timeline)
  }

  func currentEntry() -> EchoEntry {
    let defaults = UserDefaults(suiteName: appGroupId)
    return EchoEntry(
      date: Date(),
      lastItem: defaults?.string(forKey: "last_clip_content") ?? "Rien copié",
      lastType: defaults?.string(forKey: "last_clip_type") ?? "text",
      lastTime: defaults?.string(forKey: "last_clip_time") ?? ""
    )
  }

  func placeholder(in context: Context) -> EchoEntry {
    EchoEntry(date: Date(), lastItem: "Exemple texte copié", lastType: "text", lastTime: "")
  }
}

struct EchoWidgetView: View {
  var entry: Provider.Entry

  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      HStack {
        Image(systemName: iconForType(entry.lastType))
          .foregroundColor(.blue)
        Text("Echo")
          .font(.caption)
          .foregroundColor(.secondary)
        Spacer()
        Text(entry.lastTime)
          .font(.caption2)
          .foregroundColor(.secondary)
      }

      Text(entry.lastItem)
        .font(.body)
        .lineLimit(3)
        .truncationMode(.tail)

      Link("Synchroniser →", destination: URL(string: "echo://sync")!)
        .font(.caption)
        .foregroundColor(.blue)
    }
    .padding()
  }

  func iconForType(_ type: String) -> String {
    switch type {
    case "image": return "photo"
    case "url": return "link"
    case "audio": return "waveform"
    case "video": return "video"
    default: return "doc.on.clipboard"
    }
  }
}

@main
struct EchoWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "EchoWidget", provider: Provider()) { entry in
      EchoWidgetView(entry: entry)
    }
    .configurationDisplayName("Echo")
    .description("Dernier élément copié")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}
```

---

## 7. Android — Service background Kotlin

```kotlin
// android/app/src/main/kotlin/ClipboardBackgroundService.kt
import android.app.Service
import android.content.ClipboardManager
import android.content.Context
import android.os.IBinder

class ClipboardBackgroundService : Service() {

  private lateinit var clipboardManager: ClipboardManager
  private lateinit var webSocketClient: WebSocketClient

  override fun onCreate() {
    super.onCreate()
    clipboardManager = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    webSocketClient = WebSocketClient.getInstance()

    // Écouter les changements du presse-papier
    clipboardManager.addPrimaryClipChangedListener {
      handleClipboardChange()
    }

    // Notification permanente (obligatoire pour service foreground)
    startForeground(NOTIFICATION_ID, buildNotification())
  }

  private fun handleClipboardChange() {
    val clip = clipboardManager.primaryClip ?: return
    val item = clip.getItemAt(0) ?: return

    val text = item.text?.toString()
    val uri = item.uri?.toString()

    when {
      text != null -> webSocketClient.pushText(text)
      uri != null -> webSocketClient.pushUri(uri)
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  companion object {
    const val NOTIFICATION_ID = 1001
  }
}
```

---

## 8. Sécurité & Chiffrement E2E

### Principe

```
Device A                    Serveur                    Device B
   │                           │                          │
   │  Génère clé AES-256       │                          │
   │  Chiffre le contenu       │                          │
   │──────── Données chiffrées ──────────────────────────▶│
   │                           │  (voit données           │
   │                           │   illisibles)            │
   │                           │                          │  Déchiffre avec
   │                           │                          │  la même clé
```

### Implémentation JavaScript (Electron + Backend shared)

```javascript
// shared/encryption.js
const crypto = require('crypto');

class EncryptionService {
  constructor(deviceKey) {
    // Clé dérivée du mot de passe + deviceId
    this.key = crypto.scryptSync(deviceKey, 'echo-salt', 32);
  }

  encrypt(data) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.key, iv);

    let encrypted = cipher.update(
      typeof data === 'string' ? data : JSON.stringify(data),
      'utf8', 'base64'
    );
    encrypted += cipher.final('base64');
    const authTag = cipher.getAuthTag();

    return {
      iv: iv.toString('base64'),
      data: encrypted,
      tag: authTag.toString('base64')
    };
  }

  decrypt(encryptedObj) {
    const { iv, data, tag } = encryptedObj;
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      this.key,
      Buffer.from(iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(tag, 'base64'));

    let decrypted = decipher.update(data, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }
}

module.exports = EncryptionService;
```

### Implémentation Dart (Flutter)

```dart
// lib/core/encryption_service.dart
import 'package:encrypt/encrypt.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class EncryptionService {
  final _storage = FlutterSecureStorage();
  late Key _key;
  late IV _iv;

  Future<void> init() async {
    // Récupérer ou générer la clé stockée de façon sécurisée
    String? storedKey = await _storage.read(key: 'encryption_key');
    if (storedKey == null) {
      final newKey = Key.fromSecureRandom(32);
      storedKey = newKey.base64;
      await _storage.write(key: 'encryption_key', value: storedKey);
    }
    _key = Key.fromBase64(storedKey);
  }

  String encrypt(String plaintext) {
    final iv = IV.fromSecureRandom(16);
    final encrypter = Encrypter(AES(_key, mode: AESMode.gcm));
    final encrypted = encrypter.encrypt(plaintext, iv: iv);
    // Retourner IV + données chiffrées
    return '${iv.base64}:${encrypted.base64}';
  }

  String decrypt(String ciphertext) {
    final parts = ciphertext.split(':');
    final iv = IV.fromBase64(parts[0]);
    final encrypter = Encrypter(AES(_key, mode: AESMode.gcm));
    return encrypter.decrypt64(parts[1], iv: iv);
  }
}
```

---

## 9. Modèle de données

### Schéma PostgreSQL

```sql
-- Utilisateurs
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  avatar_url TEXT,
  plan VARCHAR(20) DEFAULT 'free',    -- free | pro | team
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Devices enregistrés
CREATE TABLE devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,         -- "MacBook Pro de Jean"
  type VARCHAR(20) NOT NULL,          -- desktop | ios | android
  os VARCHAR(50),                     -- Windows 11, macOS 14, etc.
  device_fingerprint VARCHAR(255) UNIQUE,
  last_seen TIMESTAMP,
  is_trusted BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Historique (persistance longue durée)
CREATE TABLE clipboard_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  device_id UUID REFERENCES devices(id),
  type VARCHAR(20) NOT NULL,          -- text | url | image | audio | video | file
  content_encrypted TEXT,             -- Pour texte/url chiffrés
  file_url TEXT,                      -- Pour médias sur S3
  file_size BIGINT,
  mime_type VARCHAR(100),
  metadata JSONB,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index pour performances
CREATE INDEX idx_clipboard_user_id ON clipboard_items(user_id);
CREATE INDEX idx_clipboard_created_at ON clipboard_items(created_at DESC);
CREATE INDEX idx_devices_user_id ON devices(user_id);
```

### Structure ClipboardItem (partagée)

```typescript
// shared/models.ts
interface ClipboardItem {
  id: string;
  userId: string;
  deviceId: string;
  type: 'text' | 'url' | 'image' | 'audio' | 'video' | 'file';
  content: string;              // Chiffré AES-256-GCM
  metadata?: {
    filename?: string;
    size?: number;
    width?: number;             // Pour images
    height?: number;
    duration?: number;          // Pour audio/vidéo
    mimeType?: string;
    preview?: string;           // Miniature base64
  };
  timestamp: number;
  ttl: number;                  // Secondes avant expiration
}
```

---

## 10. Infrastructure & Déploiement

### Architecture de production

```
Internet
    │
    ▼
[Cloudflare] ← CDN + DDoS protection
    │
    ▼
[Load Balancer / Nginx]
    │
    ├── /api/*     → Node.js API (plusieurs instances)
    ├── /ws/*      → Node.js WebSocket
    └── /files/*   → MinIO / S3
         │
    ┌────┴─────────────────┐
    │                      │
[Redis Cluster]    [PostgreSQL Primary]
                         │
                   [PostgreSQL Replica]
```

### Nginx configuration

```nginx
upstream api_backend {
  server api1:3000;
  server api2:3000;
}

server {
  listen 443 ssl;
  server_name api.echo.io;

  location /ws/ {
    proxy_pass http://api_backend;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 3600;   # 1h timeout pour WebSocket
  }

  location /api/ {
    proxy_pass http://api_backend;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

### Estimation infrastructure

| Composant | Instance | Coût mensuel estimé |
|---|---|---|
| API Node.js | 2x t3.small | ~30$ |
| Redis | cache.t3.micro | ~15$ |
| PostgreSQL | db.t3.small | ~25$ |
| MinIO / S3 | 100GB | ~5$ |
| Load Balancer | - | ~20$ |
| **Total** | | **~95$/mois** |

---

## 11. Plan de développement

### Phase 1 — MVP (2-3 mois)

```
Semaine 1-2  : Backend WebSocket + Auth JWT
Semaine 3-4  : Electron Windows/macOS (texte + liens)
Semaine 5-6  : Flutter Android (texte + liens)
Semaine 7-8  : Tests + corrections + déploiement beta
```

**Livrable MVP :** Sync texte/liens entre Windows, macOS, Android

### Phase 2 — Images & iOS (2 mois)

```
Semaine 1-2  : Support images (upload S3 + sync)
Semaine 3-4  : Flutter iOS + Share Extension Swift
Semaine 5-6  : Widget iOS + Linux Electron
Semaine 7-8  : Beta publique
```

### Phase 3 — Audio, Vidéo & Finitions (2 mois)

```
Semaine 1-2  : Support audio/vidéo
Semaine 3-4  : Historique avancé + UI polish
Semaine 5-6  : Extension Chrome/Firefox
Semaine 7-8  : Lancement App Store + Play Store
```

---

## 12. Modèle économique

| Plan | Prix | Limites |
|---|---|---|
| **Free** | 0€/mois | Texte + liens, 2 devices, TTL 24h, 5 éléments historique |
| **Pro** | 3,99€/mois | Tous médias, 10 devices, TTL 7j, 200 éléments historique |
| **Team** | 9,99€/mois | 25 devices, partage d'équipe, TTL 30j, historique illimité |
| **Enterprise** | Sur devis | Hébergement on-premise, SLA, support dédié |

### Channels de distribution

- **iOS** : App Store (100$/an compte développeur)
- **Android** : Google Play (25$ one-time)
- **Windows** : Microsoft Store + direct (NSIS installer)
- **macOS** : Mac App Store + direct (DMG)
- **Linux** : Snap Store + AppImage + deb/rpm

---

*Document généré le — Echo Technical Specifications v1.0*
