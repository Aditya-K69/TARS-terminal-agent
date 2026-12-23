import { Command, InvalidArgumentError } from "commander";
import chalk from "chalk";
import { version } from "./package.json";
import { printBanner } from "./ui/banner";
import { login, requireOpenAIKey } from "./config/env";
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
    .name("tars")
    .description(
      "TARS (Terminal-Agent for Repos): a CLI for day-to-day coding tasks, built on the OpenAI Agents SDK",
    )
    .version(version);

  // The default command: plain `tars` opens a chat
  program
    .command("chat", { isDefault: true })
    .description("Interactive chat session (default)")
    .option("-m, --mode <mode>", "agent | ask | plan", parseMode, "agent")
    .option("-v, --verbose", "Show verbose output")
    .action(async (opts: { mode: CliMode; verbose?: boolean }) => {
      requireOpenAIKey();
      printBanner();
      await startChat({ mode: opts.mode, verbose: opts.verbose });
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

  program
    .command("login")
    .description("Save your OpenAI API key")
    .action(login);

  program
    .command("doctor")
    .description("Check that TARS is ready to use")
    .action(() => {
      requireOpenAIKey();
      console.log(chalk.green(`✅ TARS ${version}`));
      console.log(chalk.green("✅ OpenAI API key found"));
    });

  return program;
}
