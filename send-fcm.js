#!/usr/bin/env node

const { sendFcm } = require("./lib/fcm");

function readArg(name, fallback = undefined) {
  const prefix = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  if (match) {
    return match.slice(prefix.length);
  }
  return process.env[name.toUpperCase()] ?? fallback;
}

async function main() {
  const result = await sendFcm({
    projectId: readArg("project-id"),
    deviceToken: readArg("device-token"),
    topic: readArg("topic"),
    title: readArg("title"),
    body: readArg("body"),
    image: readArg("image"),
    targetUrl: readArg("url"),
    dryRun: readArg("dry-run", "false") === "true",
    baseUrls: readArg("base-urls"),
    serviceAccountPath: readArg("service-account")
  });

  console.log(JSON.stringify(result));
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
