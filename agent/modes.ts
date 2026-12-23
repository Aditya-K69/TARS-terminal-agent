export type CliMode = "agent" | "ask" | "plan";

export type ModeOptions = {
  model: string;
  maxTurns: number;
  maxBudgetUsd: number;
  effort: "low" | "medium" | "high";
  canWrite: boolean;
  instructions: string;
};

const BASE_OPTIONS = {
  model: "gpt-5.4-mini",
  maxTurns: 25,
  maxBudgetUsd: 2.0,
  effort: "medium" as const,
};

export function buildModeOptions(mode: CliMode): ModeOptions {
  switch (mode) {
    case "agent":
      return {
        ...BASE_OPTIONS,
        canWrite: true,
        instructions:
          "Inspect the project, make the requested changes, and verify them.",
      };
    case "ask":
      return {
        ...BASE_OPTIONS,
        canWrite: false,
        instructions:
          "Answer questions about the project. You cannot change files or run commands.",
      };
    case "plan":
      return {
        ...BASE_OPTIONS,
        canWrite: false,
        instructions:
          "Explore the project, then propose a step-by-step plan. Do not implement it.",
      };
  }
}

export function parseCliMode(value: string): CliMode | null {
  if (value === "agent" || value === "ask" || value === "plan") {
    return value;
  }
  return null;
}
