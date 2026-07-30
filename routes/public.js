const { readSiteConfig, toApkApiResponse, DEFAULT_SPORTS_BOOK } = require("../lib/site-config");

function createPublicRouter() {
  const router = require("express").Router();

  /**
   * Public — no auth. Same contract as production clickhouse-api:
   * GET /apk/fanplay.pro → { apkDomain, version, apkDownloadUrl? }
   */
  router.get("/apk/:sportsBook", (req, res) => {
    const config = readSiteConfig();
    const sportsBook = req.params.sportsBook;

    if (sportsBook !== config.sportsBook && sportsBook !== DEFAULT_SPORTS_BOOK) {
      res.status(404).json({ error: "Unknown sports book" });
      return;
    }

    res.json(toApkApiResponse(config));
  });

  return router;
}

module.exports = { createPublicRouter };
