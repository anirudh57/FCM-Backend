# Which Firebase JSON goes where

## firebase-adminsdk → `credentials/service-account.json`
Server-only (this FCM-backend package). Used to send FCM pushes.

## google-services.json → Android `app/google-services.json`
Client config for the APK to receive FCM — not used by this backend.

---

Place the adminsdk file at:

```
FCM-backend/credentials/service-account.json
```

Never commit it. Never put it in FCM-frontend.
