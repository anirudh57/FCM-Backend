const { CognitoJwtVerifier } = require("aws-jwt-verify");

function getCognitoSettings() {
  const region = process.env.COGNITO_REGION || process.env.AWS_REGION;
  const userPoolId = process.env.COGNITO_USER_POOL_ID;
  const clientId = process.env.COGNITO_CLIENT_ID;
  const domain = process.env.COGNITO_DOMAIN;
  const redirectUri = process.env.COGNITO_REDIRECT_URI;

  const enabled = Boolean(region && userPoolId && clientId && domain);

  return {
    enabled,
    region,
    userPoolId,
    clientId,
    domain,
    redirectUri,
    hostedUiBase: enabled
      ? `https://${domain}.auth.${region}.amazoncognito.com`
      : null
  };
}

let verifier = null;

function getVerifier() {
  const settings = getCognitoSettings();
  if (!settings.enabled) {
    return null;
  }
  if (!verifier) {
    verifier = CognitoJwtVerifier.create({
      userPoolId: settings.userPoolId,
      tokenUse: "access",
      clientId: settings.clientId
    });
  }
  return verifier;
}

function getPublicCognitoConfig() {
  const settings = getCognitoSettings();
  if (!settings.enabled) {
    return { enabled: false };
  }
  return {
    enabled: true,
    region: settings.region,
    clientId: settings.clientId,
    domain: settings.domain,
    redirectUri: settings.redirectUri,
    hostedUiBase: settings.hostedUiBase
  };
}

async function requireCognitoAuth(req, res, next) {
  const settings = getCognitoSettings();
  if (!settings.enabled) {
    next();
    return;
  }

  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer (.+)$/i);
  if (!match) {
    res.status(401).json({ ok: false, error: "Sign in required." });
    return;
  }

  try {
    const jwtVerifier = getVerifier();
    const payload = await jwtVerifier.verify(match[1]);
    req.cognitoUser = payload;
    next();
  } catch {
    res.status(401).json({ ok: false, error: "Invalid or expired session." });
  }
}

module.exports = {
  getCognitoSettings,
  getPublicCognitoConfig,
  requireCognitoAuth
};
