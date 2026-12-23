import type { Usage } from "@openai/agents";

// USD per 1M tokens, standard tier (checked 22 Dec 2026)
const PRICES: Record<
  string,
  { input: number; cached: number; output: number }
> = {
  "gpt-5.4-mini": { input: 0.75, cached: 0.075, output: 4.5 },
};

const WEB_SEARCH_PRICE = 10 / 1000; // USD per call

export function calculateCost(
  model: string,
  usage: Usage,
  webSearches = 0,
): number | undefined {
  const price = PRICES[model];
  if (!price) return undefined;

  // Cached tokens are already counted in inputTokens, so split them out
  const cached = usage.inputTokensDetails.reduce(
    (sum, d) => sum + Number(d.cached_tokens ?? 0),
    0,
  );

  return (
    ((usage.inputTokens - cached) * price.input +
      cached * price.cached +
      usage.outputTokens * price.output) /
      1_000_000 +
    webSearches * WEB_SEARCH_PRICE
  );
}
