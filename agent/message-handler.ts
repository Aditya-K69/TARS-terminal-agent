import type { RunStreamEvent, RunToolCallItem } from "@openai/agents";
import { fmt, truncate } from "../ui/format.js";
import { startSpinner, stopSpinner } from "../ui/spinner.js";

export type MessageHandlerOptions = {
  verbose?: boolean;
};

function renderMarkdown(text: string): string {
  if (!process.stdout.isTTY) return text;
  return Bun.markdown
    .ansi(text, {
      colors: !process.env.NO_COLOR,
      columns: process.stdout.columns || 80,
    })
    .trimEnd();
}

function outputToString(output: unknown): string {
  return typeof output === "string" ? output : (JSON.stringify(output) ?? "");
}

// Show which command or file the built-in tools are working on
function describeCall(call: RunToolCallItem["rawItem"]): string {
  if (call.type === "shell_call")
    return `Bash: ${truncate(call.action.commands.join("; "), 120)}`;
  if (call.type === "apply_patch_call")
    return `${call.operation.type}: ${call.operation.path}`;
  return "name" in call ? call.name : call.type;
}

// Stop the spinner so it doesn't overwrite the line, then resume it
function print(line: string) {
  stopSpinner();
  console.log(line);
  startSpinner("Thinking...");
}

export function handleMessage(
  event: RunStreamEvent,
  options: MessageHandlerOptions = {},
) {
  const { verbose = false } = options;

  // Raw token deltas are too noisy to log one by one
  if (verbose && event.type !== "raw_model_stream_event") {
    const label =
      event.type === "run_item_stream_event" ? event.name : event.type;
    print(fmt.dim(`[${label}]`));
  }

  switch (event.type) {
    case "agent_updated_stream_event": {
      print(fmt.system(`Agent: ${event.agent.name}`));
      break;
    }

    case "run_item_stream_event": {
      const { item } = event;

      if (item.type === "message_output_item") {
        const text = item.content.trim();
        if (text) print(fmt.assistant(renderMarkdown(text)));
      } else if (item.type === "tool_call_item") {
        print(fmt.tool(`  → ${describeCall(item.rawItem)}`));
      } else if (item.type === "tool_call_output_item") {
        const result = outputToString(item.output).trim();
        if (result) print(fmt.toolResult(`  ← ${truncate(result, 120)}`));
      }
      break;
    }

    default:
      break;
  }
}
