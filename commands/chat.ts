import { input } from "@inquirer/prompts";
import { createSession, type AgentSession } from "../agent/create-session.js";
import { parseCliMode, type CliMode } from "../agent/modes.js";
import { runQuery } from "../agent/run-query.js";
import { SLASH_COMMANDS } from "../config/constants.js";
import { fmt } from "../ui/format.js";

export type ChatOptions = {
  mode?: CliMode;
  verbose?: boolean;
};

const CONTEXT_WINDOW = 400_000; // gpt-5.4-mini

function printSlashHelp(): void {
  console.log(fmt.label("\nSlash commands:"));
  for (const { command, description } of SLASH_COMMANDS) {
    console.log(fmt.dim(`  ${command.padEnd(22)} ${description}`));
  }
  console.log();
}

// Returns false if the line isn't a slash command
function handleSlashCommand(line: string, session: AgentSession): boolean {
  const [command, arg] = line.split(/\s+/);

  switch (command) {
    case "/help":
      printSlashHelp();
      return true;

    case "/context": {
      const percent = ((session.contextTokens / CONTEXT_WINDOW) * 100).toFixed(
        1,
      );
      console.log(
        fmt.system(
          `Context: ${session.contextTokens} / ${CONTEXT_WINDOW} tokens (${percent}%) · ` +
            `session cost: $${session.costUsd.toFixed(4)}`,
        ),
      );
      return true;
    }

    case "/mode": {
      const mode = arg ? parseCliMode(arg) : null;
      if (!mode) {
        console.log(fmt.error("Usage: /mode agent|ask|plan"));
        return true;
      }
      session.mode = mode; // applies from the next message
      console.log(fmt.mode(`Mode switched to ${mode}`));
      return true;
    }

    default:
      return false;
  }
}

export async function startChat(options: ChatOptions = {}): Promise<void> {
  const { mode = "agent", verbose = false } = options;
  const session = createSession(mode);

  console.log(fmt.mode(`Chat started in ${mode} mode`));
  console.log(fmt.dim("Type /help for commands, /exit to quit."));
  printSlashHelp();

  while (true) {
    let line: string;
    try {
      line = (await input({ message: fmt.label("You:") })).trim();
    } catch (error) {
      if (error instanceof Error && error.name === "ExitPromptError") break; // Ctrl+C
      throw error;
    }

    if (!line) continue;
    if (line === "/exit") break;
    if (handleSlashCommand(line, session)) continue;

    await runQuery(line, { mode: session.mode, verbose, session });
  }

  console.log(fmt.dim("Session ended."));
}
