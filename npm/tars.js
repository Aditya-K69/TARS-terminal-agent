#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const file = (p) => fileURLToPath(new URL(p, import.meta.url));

// Stop Bun from loading .env or bunfig.toml out of the user's project
const result = spawnSync(
  "bun",
  [
    "--no-env-file",
    `--config=${file("./bunfig.toml")}`,
    file("../index.ts"),
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" },
);

if (result.error) {
  console.error("TARS needs Bun 1.3.12 or newer: https://bun.sh");
}
process.exit(result.status ?? 1);
