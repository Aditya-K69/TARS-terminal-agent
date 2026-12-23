#!/usr/bin/env bun
import chalk from "chalk";
import { createCli } from "./cli";

try {
  await createCli().parseAsync();
} catch (error) {
  console.error(
    chalk.red(error instanceof Error ? error.message : String(error)),
  );
  process.exit(1);
}
