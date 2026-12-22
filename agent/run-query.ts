import { Agent, run, tool } from "@openai/agents";
import chalk from "chalk";
import fg from "fast-glob";
import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

// Skips dotfiles (so .env stays private) and node_modules
const globOptions = {
  dot: false,
  followSymbolicLinks: false,
  ignore: ["**/node_modules/**"],
};

// Resolve a path, refusing anything outside the project or hidden
async function safePath(file: string) {
  const root = await realpath(process.cwd());
  const full = await realpath(path.resolve(root, file));
  const parts = path.relative(root, full).split(path.sep);
  if (path.isAbsolute(parts[0]!) || parts.some((p) => p.startsWith("."))) {
    throw new Error("Access denied: " + file);
  }
  return full;
}

async function listFiles(pattern: string) {
  if (path.isAbsolute(pattern) || pattern.includes("..")) {
    throw new Error("Use a relative pattern");
  }
  return (await fg(pattern, globOptions)).sort();
}

const readTool = tool({
  name: "Read",
  description: "Read a text file in the project, with line numbers.",
  parameters: z.object({
    file_path: z.string(),
    offset: z
      .number()
      .int()
      .min(1)
      .nullable()
      .describe("First line, default 1"),
    limit: z
      .number()
      .int()
      .min(1)
      .nullable()
      .describe("Max lines, default 500"),
  }),
  execute: async ({ file_path, offset, limit }) => {
    const lines = (await readFile(await safePath(file_path), "utf8")).split(
      "\n",
    );
    const start = (offset ?? 1) - 1;
    return lines
      .slice(start, start + (limit ?? 500))
      .map((line, i) => `${start + i + 1}\t${line}`)
      .join("\n");
  },
});

const globTool = tool({
  name: "Glob",
  description: "Find files by glob pattern, e.g. src/**/*.ts",
  parameters: z.object({ pattern: z.string() }),
  execute: async ({ pattern }) =>
    (await listFiles(pattern)).slice(0, 200).join("\n") || "No files found",
});

const grepTool = tool({
  name: "Grep",
  description: "Search file contents with a JavaScript regular expression.",
  parameters: z.object({
    pattern: z.string(),
    glob: z.string().nullable().describe("Files to search, default **/*"),
  }),
  execute: async ({ pattern, glob }) => {
    const regex = new RegExp(pattern);
    const matches: string[] = [];
    for (const file of await listFiles(glob ?? "**/*")) {
      const text = await readFile(await safePath(file), "utf8");
      if (text.includes("\0")) continue; // binary file
      for (const [i, line] of text.split("\n").entries()) {
        if (regex.test(line))
          matches.push(`${file}:${i + 1}: ${line.slice(0, 300)}`);
        if (matches.length >= 100) return matches.join("\n");
      }
    }
    return matches.join("\n") || "No matches";
  },
});

const agent = new Agent({
  name: "Coding Agent",
  instructions:
    "You are a coding assistant. Use Glob, Grep and Read to inspect the project before answering.",
  model: "gpt-5.4-mini",
  tools: [readTool, globTool, grepTool],
});

export async function runQuery(prompt: string) {
  try {
    const result = await run(agent, prompt, { maxTurns: 5 });
    const output = result.finalOutput ?? "";

    if (process.stdout.isTTY) {
      process.stdout.write(
        Bun.markdown.ansi(output, {
          colors: !process.env.NO_COLOR,
          columns: process.stdout.columns || 80,
        }),
      );
    } else {
      console.log(output); // keep raw markdown when piped to a file or another command
    }
  } catch (error) {
    console.error(chalk.red("Error: "), error);
  }
}
