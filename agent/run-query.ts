import {
  MaxTurnsExceededError,
  run,
  type StreamedRunResult,
} from "@openai/agents";
import { fmt } from "../ui/format.js";
import { startSpinner, stopSpinner } from "../ui/spinner.js";
import { createAgent } from "./agent.js";
import type { AgentSession } from "./create-session.js";
import { calculateCost } from "./cost.js";
import { handleMessage } from "./message-handler.js";
import { buildModeOptions, type CliMode } from "./modes.js";
import { promptBeforeToolUse } from "./permissions.js";

export type RunQueryOptions = {
  mode?: CliMode;
  verbose?: boolean;
  session?: AgentSession; // set by chat to keep history between turns
};

export async function runQuery(prompt: string, options: RunQueryOptions = {}) {
  const { verbose = false, mode = "agent", session } = options;
  const config = buildModeOptions(mode);
  const abort = new AbortController();

  let stream: StreamedRunResult<any, any> | undefined;
  let webSearches = 0;

  const currentCost = () =>
    calculateCost(config.model, stream!.state.usage, webSearches);

  try {
    // In chat, the budget covers the whole session
    const budget = config.maxBudgetUsd - (session?.costUsd ?? 0);
    if (budget <= 0) {
      console.error(fmt.error("Session budget reached. Start a new chat."));
      return;
    }

    const agent = await createAgent(config);
    const runOptions = {
      stream: true,
      maxTurns: config.maxTurns,
      signal: abort.signal,
      session: session?.memory,
    } as const;

    startSpinner("Thinking...");
    stream = await run(agent, prompt, runOptions);

    while (true) {
      for await (const event of stream) {
        handleMessage(event, { verbose });

        // Size of the latest request and reply, for /context
        if (
          session &&
          event.type === "raw_model_stream_event" &&
          event.data.type === "response_done"
        ) {
          const { inputTokens, outputTokens } = event.data.response.usage;
          session.contextTokens = inputTokens + outputTokens;
        }

        if (
          event.type === "run_item_stream_event" &&
          event.item.type === "tool_call_item"
        ) {
          const raw = event.item.rawItem;
          if (raw.type === "hosted_tool_call" && raw.name === "web_search_call")
            webSearches++;
        }
        if ((currentCost() ?? 0) >= budget) abort.abort();
      }
      await stream.completed;
      stopSpinner();

      if (abort.signal.aborted || !stream.interruptions.length) break;

      // The run is paused: ask about each pending tool call, then resume
      for (const item of stream.interruptions) {
        const input =
          "action" in item.rawItem ? item.rawItem.action : item.rawItem;
        if (await promptBeforeToolUse(item.name ?? "tool", input)) {
          stream.state.approve(item);
        } else {
          stream.state.reject(item, { message: "User denied tool use" });
        }
      }

      startSpinner("Thinking...");
      stream = await run(agent, stream.state, runOptions);
    }
  } catch (error) {
    stopSpinner();
    if (error instanceof MaxTurnsExceededError) {
      console.error(fmt.error("Stopped: max turns reached"));
    } else if (!abort.signal.aborted) {
      console.error(fmt.error("Error: "), error);
    }
    process.exitCode = 1;
  }

  stopSpinner();
  if (abort.signal.aborted) console.error(fmt.error("Stopped: budget reached"));

  if (stream) {
    const { usage } = stream.state;
    const cost = currentCost();
    if (session) session.costUsd += cost ?? 0;
    console.log(
      fmt.dim(
        `${stream.currentTurn} turns · ${usage.inputTokens} in / ${usage.outputTokens} out · ` +
          (cost === undefined ? "cost unknown" : `$${cost.toFixed(4)}`),
      ),
    );
  }
}
