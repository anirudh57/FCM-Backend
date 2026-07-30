const { sendFcm, parseBaseUrls, getAuthStatus } = require("../lib/fcm");
const { readConfig, writeConfig } = require("../lib/config");
const { readSiteConfig, writeSiteConfig } = require("../lib/site-config");
const { getCognitoSettings } = require("../lib/cognito");

function normalizeBaseUrlsInput(apiBaseUrls, baseUrls) {
  if (baseUrls !== undefined) {
    return typeof baseUrls === "string" ? baseUrls : JSON.stringify(baseUrls);
  }
  if (Array.isArray(apiBaseUrls)) {
    return JSON.stringify(apiBaseUrls);
  }
  if (typeof apiBaseUrls === "string") {
    return apiBaseUrls;
  }
  throw new Error("Missing base URLs.");
}

function resolveTarget({ topic, deviceToken, config }) {
  return {
    topic: deviceToken ? undefined : topic || config.fcmTopic,
    deviceToken: deviceToken || undefined
  };
}

async function pushBaseUrlsToDevices(options = {}) {
  const config = readConfig();
  const {
    dryRun = false,
    projectId = config.projectId,
    topic,
    deviceToken,
    apiBaseUrls = config.apiBaseUrls
  } = options;

  const rawBaseUrls = normalizeBaseUrlsInput(apiBaseUrls);
  const target = resolveTarget({ topic, deviceToken, config });

  const result = await sendFcm({
    projectId,
    ...target,
    dryRun: Boolean(dryRun),
    baseUrls: rawBaseUrls
  });

  return { result, pushedUrls: parseBaseUrls(rawBaseUrls) };
}

function createAdminRouter() {
  const router = require("express").Router();

  router.get("/config", (_req, res) => {
    res.json({
      ok: true,
      config: readConfig(),
      site: readSiteConfig(),
      auth: getAuthStatus(),
      cognito: { enabled: getCognitoSettings().enabled }
    });
  });

  router.put("/config", (req, res) => {
    try {
      const config = writeConfig(req.body);
      res.json({ ok: true, config });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  /** Read site URL stored in data/site-config.json (admin only). */
  router.get("/site", (_req, res) => {
    res.json({ ok: true, site: readSiteConfig() });
  });

  /**
   * Update apkDomain in site-config.json, optionally notify devices via FCM.
   * Apps re-call GET /apk/fanplay.pro and load the new apkDomain.
   */
  router.put("/site", async (req, res) => {
    try {
      const { apkDomain, version, apkDownloadUrl, pushFcm, dryRun } = req.body;
      const site = writeSiteConfig({
        ...(apkDomain !== undefined ? { apkDomain } : {}),
        ...(version !== undefined ? { version } : {}),
        ...(apkDownloadUrl !== undefined ? { apkDownloadUrl } : {})
      });

      let fcm = null;
      if (pushFcm) {
        fcm = await pushBaseUrlsToDevices({ dryRun: Boolean(dryRun) });
      }

      res.json({ ok: true, site, fcm });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  router.post("/push-urls", async (req, res) => {
    try {
      const payload = await pushBaseUrlsToDevices(req.body);
      res.json({ ok: true, ...payload });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  router.post("/push-marketing", async (req, res) => {
    try {
      const config = readConfig();
      const {
        dryRun,
        projectId = config.projectId,
        topic,
        deviceToken,
        title,
        body,
        image,
        url
      } = req.body;

      const target = resolveTarget({ topic, deviceToken, config });

      const result = await sendFcm({
        projectId,
        ...target,
        dryRun: Boolean(dryRun),
        title,
        body,
        image,
        targetUrl: url
      });

      res.json({ ok: true, result });
    } catch (error) {
      res.status(400).json({ ok: false, error: error.message });
    }
  });

  return router;
}

module.exports = { createAdminRouter, pushBaseUrlsToDevices };
