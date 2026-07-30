const crypto = require("node:crypto");

const SESSION_TTL_MS = Number(process.env.SESSION_TTL_MS || 24 * 60 * 60 * 1000);
const sessions = new Map();

function createSession() {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + SESSION_TTL_MS;
  sessions.set(token, { expiresAt });
  return { token, expiresAt };
}

function validateSession(token) {
  if (!token) return false;

  const session = sessions.get(token);
  if (!session) return false;

  if (Date.now() >= session.expiresAt) {
    sessions.delete(token);
    return false;
  }

  return true;
}

function revokeSession(token) {
  if (token) {
    sessions.delete(token);
  }
}

function extractBearerToken(req) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer (.+)$/i);
  return match ? match[1] : null;
}

function isPasswordLoginEnabled() {
  return Boolean(process.env.ADMIN_API_KEY);
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") {
    return false;
  }

  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }

  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyAdminPassword(password) {
  const expected = process.env.ADMIN_API_KEY;
  if (!expected || typeof password !== "string") {
    return false;
  }
  return timingSafeEqual(password, expected);
}

module.exports = {
  createSession,
  validateSession,
  revokeSession,
  extractBearerToken,
  isPasswordLoginEnabled,
  verifyAdminPassword
};
