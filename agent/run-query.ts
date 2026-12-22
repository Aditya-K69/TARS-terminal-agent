import {
  MaxTurnsExceededError,
  run,
  type StreamedRunResult,
} from "@openai/agents";
import { fmt } from "../ui/format.js";
import { startSpinner, stopSpinner } from "../ui/spinner.js";
import { agent } from "./agent.js";
import { calculateCost } from "./cost.js";
import {
  handleMessage,
  type MessageHandlerOptions,
} from "./message-handler.js";

function printSummary(stream: StreamedRunResult<any, any>) {
  const { usage } = stream.state;
  const cost =
    typeof agent.model === "string"
      ? calculateCost(agent.model, usage)
      : undefined;

  console.log(
    fmt.dim(
      `${stream.currentTurn} turns · ${usage.inputTokens} in / ${usage.outputTokens} out · ` +
        (cost === undefined ? "cost unknown" : `$${cost.toFixed(4)}`),
    ),
  );
}

export async function runQuery(
  prompt: string,
  options: MessageHandlerOptions = {},
) {
  let stream: StreamedRunResult<any, any> | undefined;

  try {
    startSpinner("Thinking...");
    stream = await run(agent, prompt, { stream: true, maxTurns: 5 });

    for await (const event of stream) {
      handleMessage(event, options);
    }
    await stream.completed;
    stopSpinner();
  } catch (error) {
    stopSpinner();
    if (error instanceof MaxTurnsExceededError) {
      console.error(fmt.error("Stopped: max turns reached"));
    } else {
      console.error(fmt.error("Error: "), error);
    }
    process.exitCode = 1;
  }

  // Failed runs still use tokens, so report them too
  if (stream) printSummary(stream);
}
