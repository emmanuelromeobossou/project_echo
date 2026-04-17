# Echo Backend — Node.js

API REST + WebSocket pour la synchronisation du presse-papiers.

## Stack

- Node.js 20 / Express 4
- Socket.io 4 (WebSocket bidirectionnel)
- PostgreSQL 16 (utilisateurs, devices, historique long terme)
- Redis 7 (historique temps réel + file d'attente)
- MinIO / S3 (stockage médias)
- JWT (auth)

## Démarrage

```bash
cp .env.example .env
docker compose up -d redis postgres minio
npm install
npm run migrate
npm run dev     # http://localhost:3000
```

## Structure

```
src/
├── server.js
├── websocket/
│   ├── index.js
│   └── handlers/{clipboard,device}.handler.js
├── api/
│   ├── routes/{auth,clipboard,device,upload}.routes.js
│   └── middleware/{auth,error}.middleware.js
├── storage/
│   ├── redis.js / postgres.js / s3.js
│   └── migrate.js
└── auth/jwt.js
migrations/
└── 001_init.sql
```

## Endpoints

| Méthode | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | no | Inscription + enrôlement device |
| POST | `/api/auth/login` | no | Connexion + enrôlement device |
| GET | `/api/clipboard/history` | yes | 50 derniers éléments Redis |
| DELETE | `/api/clipboard/:id` | yes | Supprime un élément |
| GET | `/api/devices` | yes | Liste les devices du compte |
| DELETE | `/api/devices/:id` | yes | Révoque un device |
| POST | `/api/upload` | yes | Upload média (multipart) |
| GET | `/health` | no | Healthcheck |

## WebSocket

Connexion : `wss://api.echo.io` avec `auth: { token }`.

| Événement | Direction | Payload |
|---|---|---|
| `clipboard:push` | client → server | `{ type, content, metadata, ttl? }` |
| `clipboard:receive` | server → clients | `ClipboardItem` |
| `clipboard:history` | client ↔ server | ack avec liste |
| `clipboard:delete` | client → server | `{ id }` |
| `clipboard:deleted` | server → clients | `{ id }` |
| `device:heartbeat` | client → server | — |
