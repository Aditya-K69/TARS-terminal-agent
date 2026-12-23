import { password } from "@inquirer/prompts";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const CONFIG_DIR = path.join(homedir(), ".tars");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");

function savedKey(): string | undefined {
  try {
    return JSON.parse(readFileSync(CONFIG_FILE, "utf8")).openaiApiKey;
  } catch {
    return undefined; // no config yet
  }
}

// The environment variable wins over the saved key
export function requireOpenAIKey(): string {
  const key = process.env.OPENAI_API_KEY || savedKey();
  if (!key) {
    throw new Error(
      "No OpenAI API key found. Run `tars login` or set OPENAI_API_KEY.",
    );
  }
  process.env.OPENAI_API_KEY = key; // the Agents SDK reads it from here
  return key;
}

export async function login(): Promise<void> {
  const key = (
    await password({ message: "Paste your OpenAI API key:", mask: "*" })
  ).trim();
  if (!key) throw new Error("No key entered");

  mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
  writeFileSync(CONFIG_FILE, JSON.stringify({ openaiApiKey: key }), {
    mode: 0o600,
  });
  console.log(`Saved to ${CONFIG_FILE}`);
}
