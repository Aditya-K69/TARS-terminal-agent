import { Command, InvalidArgumentError } from "commander";
import { printBanner } from "./ui/banner";
import { requireOpenAIKey } from "./config/env";
import chalk from "chalk";
import { runQuery } from "./agent/run-query";
import { parseCliMode, type CliMode } from "./agent/modes";
import { startChat } from "./commands/chat";

function parseMode(value: string): CliMode {
  const mode = parseCliMode(value);
  if (!mode) {
    throw new InvalidArgumentError("Use agent, ask, or plan.");
  }
  return mode;
}

export function createCli() {
  const program = new Command()
    .name("TARS")
    .description(
      "TARS, i.e. Terminal-Agent for Repos, is a CLI for day-to-day small coding tasks that uses the OpenAI Agents SDK",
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
    .description("Check environment is ready")
    .action(() => {
      if (!Bun.markdown?.ansi) {
        throw new Error("Please run `bun upgrade`");
      }
      requireOpenAIKey();
      console.log(chalk.green("✅ Bun is up to date"));
      console.log(chalk.green("✅ OpenAI API key is set"));
    });

  program
    .command("ask")
    .description("Ask a question about the project (read-only)")
    .argument("<prompt>", "The question to ask")
    .option("-v, --verbose", "Show verbose output")
    .action(async (prompt: string, opts: { verbose?: boolean }) => {
      requireOpenAIKey();
      await runQuery(prompt, { mode: "ask", verbose: opts.verbose });
    });

  program
    .command("chat")
    .description("Interactive chat session")
    .option("-m, --mode <mode>", "agent | ask | plan", parseMode, "agent")
    .option("-v, --verbose", "Show verbose output")
    .action(async (opts: { mode: CliMode; verbose?: boolean }) => {
      requireOpenAIKey();
      await startChat({ mode: opts.mode, verbose: opts.verbose });
    });

  program
    .command("run")
    .description("Run a coding task")
    .argument("<prompt>", "The task for the agent")
    .option("-m, --mode <mode>", "agent | ask | plan", parseMode, "agent")
    .option("-v, --verbose", "Show verbose output")
    .action(
      async (prompt: string, opts: { mode: CliMode; verbose?: boolean }) => {
        requireOpenAIKey();
        await runQuery(prompt, { mode: opts.mode, verbose: opts.verbose });
      },
    );

  program.action(() => {
    program.help();
  });

  return program;
}
