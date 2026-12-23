import {
  applyDiff,
  applyPatchTool,
  shellTool,
  type Editor,
  type Shell,
} from "@openai/agents";
import { exec } from "node:child_process";
import { mkdir, readFile, realpath, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

// Refuse edits outside the project, or to .git and .env files
async function writablePath(file: string) {
  const root = await realpath(process.cwd());
  const full = path.resolve(root, file);

  // Follow symlinks on the closest part of the path that already exists
  let existing = full;
  let real: string | undefined;
  while (!(real = await realpath(existing).catch(() => undefined))) {
    existing = path.dirname(existing);
  }
  const resolved = path.join(real, path.relative(existing, full));

  const parts = path.relative(root, resolved).split(path.sep);
  if (
    path.isAbsolute(parts[0]!) ||
    parts.some((p) => p === ".." || p === ".git" || p.startsWith(".env"))
  ) {
    throw new Error("Write denied: " + file);
  }
  return resolved;
}

const editor: Editor = {
  async createFile({ path: file, diff }) {
    const full = await writablePath(file);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, applyDiff("", diff, "create"), { flag: "wx" });
    return { output: `Created ${file}` };
  },
  async updateFile({ path: file, diff }) {
    const full = await writablePath(file);
    await writeFile(full, applyDiff(await readFile(full, "utf8"), diff));
    return { output: `Updated ${file}` };
  },
  async deleteFile({ path: file }) {
    await unlink(await writablePath(file));
    return { output: `Deleted ${file}` };
  },
};

// Keep secrets such as OPENAI_API_KEY out of commands the model runs
function cleanEnv() {
  return Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !/KEY|SECRET|TOKEN|PASSWORD/i.test(name),
    ),
  );
}

const shell: Shell = {
  async run({ commands, timeoutMs, maxOutputLength }) {
    const limit = maxOutputLength ?? 10_000;
    const output = [];

    for (const command of commands) {
      output.push(
        await new Promise<{
          stdout: string;
          stderr: string;
          outcome: { type: "timeout" } | { type: "exit"; exitCode: number };
        }>((resolve) => {
          exec(
            command,
            {
              env: cleanEnv(),
              timeout: timeoutMs ?? 60_000,
              maxBuffer: 10 * 1024 * 1024,
            },
            (error, stdout, stderr) => {
              resolve({
                stdout: stdout.slice(-limit),
                stderr: stderr.slice(-limit),
                outcome: error?.killed
                  ? { type: "timeout" }
                  : {
                      type: "exit",
                      exitCode:
                        typeof error?.code === "number"
                          ? error.code
                          : error
                            ? 1
                            : 0,
                    },
              });
            },
          );
        }),
      );
    }
    return { output, maxOutputLength };
  },
};

export const writeTools = [
  applyPatchTool({ editor }), // file edits are auto-approved (like acceptEdits)
  shellTool({ shell, needsApproval: true }), // commands ask first
];
