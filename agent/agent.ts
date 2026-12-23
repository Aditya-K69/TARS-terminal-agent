import { Agent, webSearchTool } from "@openai/agents";
import { readFile } from "node:fs/promises";
import type { ModeOptions } from "./modes.js";
import { readTools } from "./read-tools.js";
import { writeTools } from "./write-tools.js";

// Project instructions, similar to settingSources: ["project"]
async function projectInstructions() {
  for (const file of ["AGENTS.md", "CLAUDE.md"]) {
    const text = await readFile(file, "utf8").catch(() => "");
    if (text) return `\n\nProject instructions (${file}):\n${text}`;
  }
  return "";
}

export async function createAgent(options: ModeOptions) {
  return new Agent({
    name: "Coding Agent",
    model: options.model,
    instructions: `You are a coding assistant. ${options.instructions}${await projectInstructions()}`,
    modelSettings: { reasoning: { effort: options.effort } },
    tools: [
      ...readTools,
      webSearchTool(),
      ...(options.canWrite ? writeTools : []),
    ],
  });
}
