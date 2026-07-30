const {
  createSession,
  extractBearerToken,
  isPasswordLoginEnabled,
  revokeSession,
  validateSession,
  verifyAdminPassword
} = require("../lib/session-auth");
const { getAuthStatus } = require("../lib/admin-auth");
const { getPublicCognitoConfig } = require("../lib/cognito");

function createAuthRouter() {
  const router = require("express").Router();

  router.get("/status", (_req, res) => {
    res.json({
      ok: true,
      ...getAuthStatus(),
      cognito: getPublicCognitoConfig()
    });
  });

  router.get("/cognito-config", (_req, res) => {
    res.json({ ok: true, config: getPublicCognitoConfig() });
  });

  router.post("/login", (req, res) => {
    if (!isPasswordLoginEnabled()) {
      res.status(400).json({
        ok: false,
        error: "Password login is not configured. Set ADMIN_API_KEY on the server."
      });
      return;
    }

    const { password } = req.body || {};
    if (!verifyAdminPassword(password)) {
      res.status(401).json({ ok: false, error: "Invalid password." });
      return;
    }

    const session = createSession();
    res.json({
      ok: true,
      token: session.token,
      expiresAt: session.expiresAt
    });
  });

  router.post("/logout", (req, res) => {
    revokeSession(extractBearerToken(req));
    res.json({ ok: true });
  });

  router.get("/me", (req, res) => {
    const token = extractBearerToken(req);
    if (!validateSession(token)) {
      res.status(401).json({ ok: false, error: "Not signed in." });
      return;
    }

    res.json({ ok: true, authenticated: true });
  });

  return router;
}

module.exports = { createAuthRouter };
