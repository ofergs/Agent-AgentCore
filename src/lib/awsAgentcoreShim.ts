import { randomUUID } from "node:crypto";

export type JsonSchema = Record<string, unknown>;

export type AgentTool<I = unknown, O = unknown> = {
  name: string;
  description: string;
  schema: JsonSchema;
  handler: (input: I) => Promise<O>;
  autoMatch?: (utterance: string) => Partial<I> | null;
};

export type AgentCoreOptions = {
  modelId: string;
  systemPrompt: string;
  reasoningMode?: "cot" | "none";
  toolChoice?: "auto" | "never";
  maxToolIterations?: number;
  verbose?: boolean;
};

export type ToolInvocation = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result: unknown;
};

export type AgentRunResult = {
  finalResponse: string;
  toolInvocations: ToolInvocation[];
  reasoningSteps: string[];
};

/**
 * Lightweight teaching implementation that mimics the way the AWS Agentcore
 * orchestration layer keeps track of tools, reasoning steps, and responses.
 * Replace this class with the official Agentcore SDK when running against
 * the managed service — the rest of the code (agent definition, tools, CLI)
 * stays the same.
 */
export class AgentCoreEngine {
  private readonly options: Required<AgentCoreOptions>;
  private readonly tools = new Map<string, AgentTool>();

  constructor(options: AgentCoreOptions) {
    this.options = {
      reasoningMode: "cot",
      toolChoice: "auto",
      maxToolIterations: 3,
      verbose: true,
      ...options
    };
  }

  registerTool<TInput, TOutput>(tool: AgentTool<TInput, TOutput>) {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool ${tool.name} already registered.`);
    }
    this.tools.set(tool.name, tool as AgentTool);
    this.log(`Registered tool → ${tool.name}`);
  }

  listTools() {
    return Array.from(this.tools.values()).map(({ handler, ...rest }) => rest);
  }

  /**
   * Main entry point used by the CLI / HTTP layer.
   */
  async run(userInput: string): Promise<AgentRunResult> {
    const reasoningSteps: string[] = [];
    reasoningSteps.push(`User asked: ${userInput}`);

    const plannedTool = this.planTool(userInput, reasoningSteps);

    if (!plannedTool) {
      const fallback = this.composeFallbackAnswer(userInput, reasoningSteps);
      return { finalResponse: fallback, toolInvocations: [], reasoningSteps };
    }

    const { tool, args } = plannedTool;
    const invocationArgs = args ?? (tool.autoMatch?.(userInput) ?? {});

    reasoningSteps.push(`Calling tool ${tool.name} with args ${JSON.stringify(invocationArgs)}`);

    const result = await tool.handler(invocationArgs);
    const toolInvocation: ToolInvocation = {
      id: randomUUID(),
      name: tool.name,
      arguments: invocationArgs,
      result
    };

    const finalResponse = this.composeToolAwareAnswer(userInput, result, reasoningSteps);

    return {
      finalResponse,
      toolInvocations: [toolInvocation],
      reasoningSteps
    };
  }

  private planTool(userInput: string, reasoningSteps: string[]) {
    if (this.options.toolChoice === "never") {
      reasoningSteps.push("Tool usage disabled via config.");
      return null;
    }

    const normalized = userInput.toLowerCase();

    for (const tool of this.tools.values()) {
      if (tool.autoMatch) {
        const autoArgs = tool.autoMatch(userInput);
        if (autoArgs) {
          reasoningSteps.push(`autoMatch suggested → ${tool.name}`);
          return { tool, args: autoArgs };
        }
      }

      if (normalized.includes(tool.name.replace(/_/g, " "))) {
        reasoningSteps.push(`Matched literal tool name for ${tool.name}`);
        return { tool, args: undefined };
      }

      if (normalized.includes("weather") && tool.name.includes("weather")) {
        reasoningSteps.push(`Keyword detection picked weather tool`);
        return { tool, args: undefined };
      }
    }

    reasoningSteps.push("No obvious tool match. Falling back to raw LLM response.");
    return null;
  }

  private composeFallbackAnswer(userInput: string, reasoningSteps: string[]) {
    reasoningSteps.push("Returning synthesized answer (no tool).");
    return [
      `Model (${this.options.modelId}) response:`,
      `I could not find a tool match for "${userInput}" but you can add one by registering it inside agents/weatherAgent.ts.`,
      `Current system prompt: ${this.options.systemPrompt}`
    ].join("\n");
  }

  private composeToolAwareAnswer(userInput: string, toolResult: unknown, reasoningSteps: string[]) {
    reasoningSteps.push("Summarizing tool result for the user.");
    if (typeof toolResult === "object" && toolResult !== null && "summary" in toolResult) {
      return `Here is what I found: ${(toolResult as { summary: string }).summary}`;
    }

    return [
      `I called a tool with your request: "${userInput}"`,
      `Raw result: ${JSON.stringify(toolResult, null, 2)}`
    ].join("\n");
  }

  private log(message: string) {
    if (this.options.verbose) {
      console.log(`[agentcore] ${message}`);
    }
  }
}
