const fs = require("node:fs");
const path = require("node:path");
const {
  DEFAULT_API_BASE_URLS,
  DEFAULT_PROJECT_ID,
  DEFAULT_FCM_TOPIC
} = require("./defaults");

const CONFIG_DIR = path.join(__dirname, "..", "data");
const CONFIG_PATH = path.join(CONFIG_DIR, "config.json");

function defaultConfig() {
  return {
    apiBaseUrls: [...DEFAULT_API_BASE_URLS],
    projectId: DEFAULT_PROJECT_ID,
    fcmTopic: DEFAULT_FCM_TOPIC
  };
}

function readConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    return defaultConfig();
  }
  try {
    const raw = fs.readFileSync(CONFIG_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return { ...defaultConfig(), ...parsed };
  } catch {
    return defaultConfig();
  }
}

function writeConfig(updates) {
  const current = readConfig();
  const next = { ...current, ...updates };

  if (!Array.isArray(next.apiBaseUrls) || next.apiBaseUrls.length === 0) {
    throw new Error("At least one URL is required.");
  }

  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2));
  return next;
}

module.exports = {
  readConfig,
  writeConfig,
  CONFIG_PATH
};
