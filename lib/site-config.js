const fs = require("node:fs");
const path = require("node:path");

const DATA_DIR = path.join(__dirname, "..", "data");
const SITE_CONFIG_PATH = path.join(DATA_DIR, "site-config.json");

const DEFAULT_SPORTS_BOOK = "fanplay.pro";

function defaultSiteConfig() {
  return {
    sportsBook: DEFAULT_SPORTS_BOOK,
    apkDomain: "https://fanplay.pro",
    version: "4.0.0",
    apkDownloadUrl: null,
    updatedAt: null
  };
}

function readSiteConfig() {
  if (!fs.existsSync(SITE_CONFIG_PATH)) {
    return defaultSiteConfig();
  }
  try {
    const raw = fs.readFileSync(SITE_CONFIG_PATH, "utf8");
    return { ...defaultSiteConfig(), ...JSON.parse(raw) };
  } catch {
    return defaultSiteConfig();
  }
}

function writeSiteConfig(updates) {
  const next = {
    ...readSiteConfig(),
    ...updates,
    updatedAt: new Date().toISOString()
  };

  if (!next.apkDomain || !next.apkDomain.startsWith("http")) {
    throw new Error("apkDomain must be a valid http(s) URL.");
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SITE_CONFIG_PATH, JSON.stringify(next, null, 2));
  return next;
}

/** Response shape expected by the Android app (MainActivity.fetchApkApiResponse). */
function toApkApiResponse(config) {
  const body = {
    apkDomain: config.apkDomain,
    version: config.version || "4.0.0"
  };
  if (config.apkDownloadUrl) {
    body.apkDownloadUrl = config.apkDownloadUrl;
  }
  return body;
}

module.exports = {
  readSiteConfig,
  writeSiteConfig,
  toApkApiResponse,
  SITE_CONFIG_PATH,
  DEFAULT_SPORTS_BOOK
};
