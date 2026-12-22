import { Command } from "commander";
import { printBanner } from "./ui/banner";
import { requireOpenAIKey } from "./config/env";
import chalk from "chalk";
import { runQuery } from "./agent/run-query";

export function createCli() {
  const program = new Command()
    .name("TARS")
    .description(
      "TARS ie, Terminal-Agent for Repos, is a CLI for day-to-day small coding tasks that uses Open AI Agents SDK",
    )
    .version("0.0.1");

  program
    .command("hello")
    .description("Prints Hello, use for testing")
    .action(() => {
      console.log("Hello, I am T.A.R.S");
    });

  program
    .command("banner")
    .description("Display the banner")
    .action(() => {
      printBanner();
    });

  program
    .command("doctor")
    .description("Check if environment is ready")
    .action(async () => {
      const { execa } = await import("execa");
      const { stdout } = await execa("node", ["-v"]);
      if (Number(stdout.slice(1)) < 18) {
        throw new Error("Node.js version 18 or higher is required ");
      }

      const apiKey = requireOpenAIKey();
      if (!apiKey) {
        throw new Error("Open AI API key is not set");
      }
      console.log(chalk.green("Node.js requirement satisfied"));
      console.log(chalk.green("API Key requirement satisfied"));
    });

  program
    .command("ask")
    .description("Ask a question, returns a answer")
    .argument("<prompt>", "The prompt to send to the agent")
    .option("-v, --verbose", "Show verbose output")
    .action(async (prompt: string, opts: { verbose?: boolean }) => {
      requireOpenAIKey();
      await runQuery(prompt, { verbose: opts.verbose });
    });

  program.action(() => {
    program.help();
  });

  return program;
}
