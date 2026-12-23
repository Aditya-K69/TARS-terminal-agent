import { confirm } from "@inquirer/prompts";

export async function promptBeforeToolUse(
  toolName: string,
  input: unknown,
): Promise<boolean> {
  // Nobody to ask when piped or in CI, so deny
  if (!process.stdin.isTTY) return false;

  const preview = JSON.stringify(input, null, 2) ?? "";
  return confirm({
    message: `Allow tool "${toolName}"?\n${preview}`,
    default: false,
  });
}
