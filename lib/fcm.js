const crypto = require("node:crypto");
const fs = require("node:fs");
const { SERVICE_ACCOUNT_PATH } = require("./defaults");

function resolveServiceAccountPath(explicitPath) {
  return explicitPath || SERVICE_ACCOUNT_PATH;
}

function getAuthStatus(explicitPath) {
  const path = resolveServiceAccountPath(explicitPath);
  return {
    serviceAccountPath: path,
    configured: fs.existsSync(path)
  };
}

function parseBaseUrls(raw) {
  if (!raw) {
    throw new Error("Missing base URLs.");
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error("baseUrls JSON must be a non-empty array.");
    }
    return parsed;
  } catch {
    const split = raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (split.length === 0) {
      throw new Error("baseUrls must not be empty.");
    }
    return split;
  }
}

function base64UrlEncode(value) {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function getAccessTokenFromServiceAccount(serviceAccountPath) {
  const raw = fs.readFileSync(serviceAccountPath, "utf8");
  const serviceAccount = JSON.parse(raw);

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claimSet = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  };
  const unsignedJwt = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(claimSet)
  )}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsignedJwt);
  const signature = signer.sign(serviceAccount.private_key, "base64");
  const jwt = `${unsignedJwt}.${signature
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")}`;

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt
    })
  });

  const tokenText = await tokenResponse.text();
  if (!tokenResponse.ok) {
    throw new Error(
      `Failed to get OAuth token from service account (${tokenResponse.status}): ${tokenText}`
    );
  }

  const tokenJson = JSON.parse(tokenText);
  if (!tokenJson.access_token) {
    throw new Error("OAuth token response did not include access_token");
  }
  return tokenJson.access_token;
}

async function getAccessToken(options = {}) {
  const path = resolveServiceAccountPath(options.serviceAccountPath);

  if (!fs.existsSync(path)) {
    throw new Error(
      `Service account JSON not found at ${path}. Place your Firebase service account file at credentials/service-account.json in this project, or set GOOGLE_APPLICATION_CREDENTIALS.`
    );
  }

  return getAccessTokenFromServiceAccount(path);
}

function buildPayload(options) {
  const {
    deviceToken,
    topic,
    title,
    body,
    image,
    targetUrl,
    dryRun = false,
    baseUrls: rawBaseUrls
  } = options;

  if (!deviceToken && !topic) {
    throw new Error("Missing target. Provide a device token or topic.");
  }

  const target = topic ? { topic } : { token: deviceToken };

  let payload;
  if (rawBaseUrls) {
    const baseUrls = parseBaseUrls(rawBaseUrls);
    const notification =
      title || body
        ? {
            ...(title ? { title } : {}),
            ...(body ? { body } : {})
          }
        : undefined;
    payload = {
      validate_only: dryRun,
      message: {
        ...target,
        data: {
          baseUrls: JSON.stringify(baseUrls)
        }
      }
    };
    if (notification) {
      payload.message.notification = notification;
    }
  } else {
    if (!title && !body) {
      throw new Error(
        "Marketing push requires title and/or body (or provide base URLs for a config update)."
      );
    }
    payload = {
      validate_only: dryRun,
      message: {
        ...target,
        data: {
          ...(title ? { title } : {}),
          ...(body ? { body } : {}),
          ...(image ? { image } : {}),
          ...(targetUrl ? { url: targetUrl } : {})
        }
      }
    };
  }

  return payload;
}

async function sendFcm(options) {
  const { projectId } = options;

  if (!projectId) {
    throw new Error("Missing project ID.");
  }

  const accessToken = await getAccessToken({
    serviceAccountPath: options.serviceAccountPath
  });

  const payload = buildPayload(options);

  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; UTF-8"
      },
      body: JSON.stringify(payload)
    }
  );

  const responseText = await response.text();
  if (!response.ok) {
    throw new Error(`FCM send failed (${response.status}): ${responseText}`);
  }

  try {
    return JSON.parse(responseText);
  } catch {
    return { raw: responseText };
  }
}

module.exports = {
  parseBaseUrls,
  getAccessToken,
  getAuthStatus,
  buildPayload,
  sendFcm,
  SERVICE_ACCOUNT_PATH
};
