require("dotenv").config({ path: require("node:path").join(__dirname, ".env") });

const express = require("express");
const path = require("node:path");
const { getCognitoSettings } = require("./lib/cognito");
const { getAuthStatus, requireAdminAuth } = require("./lib/admin-auth");
const { getAuthStatus: getFcmAuthStatus } = require("./lib/fcm");
const { createPublicRouter } = require("./routes/public");
const { createAdminRouter } = require("./routes/admin");
const { createAuthRouter } = require("./routes/auth");

const PORT = process.env.PORT || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

const app = express();
app.use(express.json({ limit: "1mb" }));

/** Allow separate frontend (FCM-frontend) to call this API. */
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowed = CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean);

  if (!origin || allowed.includes("*") || allowed.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin || allowed[0] || "*");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization, X-Admin-Key"
    );
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, OPTIONS"
    );
  }

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  next();
});

/** Public — APK calls GET /apk/fanplay.pro (no auth). */
app.use(createPublicRouter());

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    fcm: getFcmAuthStatus(),
    auth: getAuthStatus(),
    cognito: { enabled: getCognitoSettings().enabled }
  });
});

/** Public auth routes — login, status, cognito config. */
app.use("/api/auth", createAuthRouter());

/** Protected admin + FCM routes. */
const adminApi = express.Router();
adminApi.use(requireAdminAuth);
adminApi.use(createAdminRouter());
app.use("/api", adminApi);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.listen(PORT, () => {
  const fcm = getFcmAuthStatus();
  const auth = getAuthStatus();
  console.log(`FCM-backend running at http://localhost:${PORT}`);
  console.log(`Public APK API: http://localhost:${PORT}/apk/fanplay.pro`);
  console.log(`CORS origins: ${CORS_ORIGIN}`);
  console.log(
    fcm.configured
      ? `FCM service account: ${fcm.serviceAccountPath}`
      : "FCM service account: MISSING"
  );
  if (auth.cognitoEnabled) {
    console.log("Admin auth: Cognito");
  } else if (auth.passwordLoginEnabled) {
    console.log("Admin auth: password login (ADMIN_API_KEY)");
  } else {
    console.log("Admin auth: open (set ADMIN_API_KEY or Cognito env vars)");
  }
});
