# FCM-backend

API server for FanPlay FCM admin + public APK config.

## Setup

```bash
cd FCM-backend
cp .env.example .env
# Set ADMIN_API_KEY and CORS_ORIGIN

# Place Firebase adminsdk JSON here:
cp /path/to/firebase-adminsdk.json credentials/service-account.json

npm install
npm start
```

Runs on `http://localhost:3000` by default.

## Env (`.env`)

| Variable | Purpose |
|----------|---------|
| `PORT` | Server port (default `3000`) |
| `ADMIN_API_KEY` | Admin login password |
| `CORS_ORIGIN` | Frontend origin(s), e.g. `http://localhost:5173` |
| `GOOGLE_APPLICATION_CREDENTIALS` | Optional path to service account JSON |

## Routes

| Route | Auth | Purpose |
|-------|------|---------|
| `GET /apk/fanplay.pro` | Public | `{ apkDomain, version }` for APK |
| `GET /api/health` | Public | Health check |
| `POST /api/auth/login` | Public | Password login → session token |
| `GET/PUT /api/site` | Admin | Site URL in `data/site-config.json` |
| `POST /api/push-urls` | Admin | FCM baseUrls push |
| `POST /api/push-marketing` | Admin | Marketing notification |

## Zip for deploy

```bash
cd FCM-backend
zip -r ../FCM-backend.zip . -x "node_modules/*" -x ".env" -x "data/*" -x "credentials/*.json"
```

Add `.env` and `credentials/service-account.json` on the server after unzip.
