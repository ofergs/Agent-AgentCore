import { agentCoreConfig } from "../config/agentcore";
import { AgentCoreEngine } from "../src/lib/awsAgentcoreShim";
import { weatherToolDefinition } from "../tools/weatherTool";

/**
 * Factory that assembles the bits an AWS Agentcore agent needs: a system prompt,
 * registered tools, and any runtime knobs. Keeping the registration code in its
 * own file mirrors how you would define multiple agents in a larger codebase
 * (e.g. salesAgent.ts, supportAgent.ts, etc.).
 */
export function createWeatherAgent() {
  const agent = new AgentCoreEngine({
    modelId: agentCoreConfig.modelId,
    systemPrompt: agentCoreConfig.systemPrompt,
    reasoningMode: agentCoreConfig.reasoningMode,
    toolChoice: agentCoreConfig.toolChoice,
    verbose: agentCoreConfig.verbose
  });

  agent.registerTool(weatherToolDefinition);

  return agent;
}

export type WeatherAgent = ReturnType<typeof createWeatherAgent>;
