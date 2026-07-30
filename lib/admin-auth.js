const { getCognitoSettings, getVerifier } = require("./cognito");
const {
  extractBearerToken,
  isPasswordLoginEnabled,
  validateSession
} = require("./session-auth");

async function requireAdminAuth(req, res, next) {
  const cognito = getCognitoSettings();
  const adminKey = process.env.ADMIN_API_KEY;
  const bearer = extractBearerToken(req);
  const headerKey = req.headers["x-admin-key"];

  if (bearer && validateSession(bearer)) {
    req.authMethod = "session";
    next();
    return;
  }

  if (cognito.enabled && bearer) {
    try {
      const jwtVerifier = getVerifier();
      const payload = await jwtVerifier.verify(bearer);
      req.cognitoUser = payload;
      req.authMethod = "cognito";
      next();
      return;
    } catch {
      // Fall through to other auth methods.
    }
  }

  if (adminKey) {
    const provided = headerKey || bearer;
    if (provided === adminKey) {
      req.authMethod = "api-key";
      next();
      return;
    }
  }

  if (!cognito.enabled && !adminKey) {
    req.authMethod = "none";
    next();
    return;
  }

  res.status(401).json({ ok: false, error: "Sign in required." });
}

function getAuthStatus() {
  const cognito = getCognitoSettings();
  const passwordLogin = isPasswordLoginEnabled();

  return {
    required: cognito.enabled || passwordLogin,
    cognitoEnabled: cognito.enabled,
    passwordLoginEnabled: passwordLogin && !cognito.enabled,
    methods: [
      ...(cognito.enabled ? ["cognito"] : []),
      ...(passwordLogin ? ["password"] : []),
      ...(passwordLogin ? ["api-key"] : [])
    ]
  };
}

module.exports = { requireAdminAuth, getAuthStatus };
