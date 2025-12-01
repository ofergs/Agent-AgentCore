import { config as loadEnv } from "dotenv";

loadEnv();

export type AgentCoreAppConfig = {
  modelId: string;
  systemPrompt: string;
  reasoningMode: "cot" | "none";
  toolChoice: "auto" | "never";
  verbose: boolean;
};

/**
 * Central place to tweak how AWS Agentcore behaves. In a production setup
 * you would likely load this from a dedicated config service or Parameter
 * Store. Keeping it in a single file makes it very obvious for newcomers
 * where to swap models, prompts, or reasoning parameters.
 */
export const agentCoreConfig: AgentCoreAppConfig = {
  modelId: process.env.AGENTCORE_MODEL_ID ?? "anthropic.claude-3-5-sonnet-20241022-v1:0",
  systemPrompt:
    process.env.AGENTCORE_SYSTEM_PROMPT ??
    "You are WeatherWise, a helpful assistant that relies on the registered tools instead of guessing.",
  reasoningMode: "cot",
  toolChoice: (process.env.AGENTCORE_TOOL_CALLING_MODE as "auto" | "never") ?? "auto",
  verbose: process.env.AGENTCORE_VERBOSE === "true"
};
