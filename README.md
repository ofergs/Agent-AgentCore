# AWS Agentcore Learning Agent

A teaching-friendly GenAI agent that showcases how to orchestrate tools with **AWS Agentcore** (represented in this repo by the `awsAgentcoreShim` helper), wire in a weather tool, and expose both a CLI and a minimal HTTP endpoint. Every file is intentionally small and well commented so you can see exactly where to plug in real Bedrock models, add more tools, or tweak prompts.

> ℹ️ The `src/lib/awsAgentcoreShim.ts` file mimics the structure of the official Agentcore SDK so this sample can run without private dependencies. When you have access to the real package, replace the shim with `import { AgentCore } from "aws-agentcore"` and keep the rest of the project as-is.

## Project layout

```
config/agentcore.ts        # Central place for model + prompt configuration
agents/weatherAgent.ts     # Creates an agent instance and registers tools
src/lib/awsAgentcoreShim   # Tiny orchestration layer that imitates Agentcore
tools/weatherTool.ts       # Example tool that reads a JSON dataset
src/index.ts               # Interactive CLI adapter
src/server.ts              # Express HTTP adapter (optional)
data/sampleWeather.json    # Mock data the tool can read
```

## Prerequisites

- Node.js 20+
- npm 10+
- AWS credentials **only** if you want to swap the shim for the real Agentcore client.

## Setup

```bash
npm install
cp .env.example .env   # optional; only needed when overriding defaults
```

Key environment variables (see `.env.example`):

- `AWS_REGION` – region for Bedrock/Agentcore.
- `AGENTCORE_MODEL_ID` – model identifier used for narration when no tools fire.
- `AGENTCORE_TOOL_CALLING_MODE` – set to `never` to disable auto tools.
- `AGENTCORE_SHOW_REASONING` – set to `true` to print CoT-style traces in the CLI.

## Running the agent

### CLI

```
npm run dev:cli
```

Sample interaction:

```
🌤️  AWS Agentcore demo CLI
Type 'exit' to quit. Try: what's the weather in Seattle?

You › what's the weather in Seattle today?
Tool calls:
  • get_local_weather({"location":"seattle"})

Agent › Here is what I found: Cloudy with light rain • 12°C • humidity 81%
```

### HTTP adapter (optional)

```
npm run dev:http
# POST queries
curl -X POST http://localhost:3333/query \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"weather for san francisco"}'
```

## How it works

1. **Agentcore configuration (`config/agentcore.ts`)** – Loads environment variables and exposes `agentCoreConfig`. Swap models, prompts, reasoning mode, or verbosity here without touching the rest of the codebase.
2. **Agent definition (`agents/weatherAgent.ts`)** – Instantiates `AgentCoreEngine`, applies the config, and registers the available tools. This is the place to add or remove tools, or to create additional specialized agents.
3. **Tools (`tools/weatherTool.ts`)** – Implements a concrete action with input/output typing plus a JSON schema. The `autoMatch` helper shows Agentcore how to extract structured arguments from natural language so the agent can invoke the tool automatically.
4. **Interaction layers** – `src/index.ts` hosts a REPL-style CLI, while `src/server.ts` exposes an Express endpoint. Both simply pass user prompts into the agent and display the JSON response (assistant text, reasoning steps, tool trace).
5. **Shim vs. real Agentcore** – `src/lib/awsAgentcoreShim.ts` mimics the public Agentcore API (prompt loop, reasoning log, tool registry). Replace it with the official SDK when you want the managed orchestration, Bedrock reasoning loop, or Guardrails. The surrounding files will continue to work unchanged.

## Adding your own tools

1. Create a file in `tools/` that exports `{ name, description, schema, handler, autoMatch }`.
2. Register it inside `agents/weatherAgent.ts` (or create a new agent factory for other domains).
3. Update the README with sample prompts so people know how to trigger it.

Because the tool schema is plain JSON, you can easily reuse it for validation, OpenAPI docs, or tests. The handler can call any backend: HTTP APIs, DynamoDB, local files, or Step Functions.

## Swapping in the real AWS Agentcore SDK

1. Install the official package once it is available to you (private preview users get credentials from AWS):
   ```bash
   npm install aws-agentcore
   ```
2. Replace the shim import:
   ```ts
   // agents/weatherAgent.ts
   import { AgentCore } from "aws-agentcore";
   ```
3. Remove `src/lib/awsAgentcoreShim.ts`. The remaining code already passes the right shape of configuration and tool definitions.
4. Provide AWS credentials plus Bedrock access (for example via `AWS_PROFILE` or environment variables). Agentcore will automatically call the Bedrock model you set in `AGENTCORE_MODEL_ID` and orchestrate structured tool calls.

## Example prompts to try

- `what's the weather in Seattle today?`
- `Can you check the weather for San Francisco?`
- `weather for new york`
- `Remind me what tools you know` (demonstrates fallback behavior when no tool is matched)

## Troubleshooting

- **No tool match** – The agent prints a hint telling you where to register new tools. Make sure your prompt includes the keyword ("weather") or expand the `autoMatch` logic.
- **Need more logging** – Set `AGENTCORE_SHOW_REASONING=true` to see each reasoning step in the CLI. The HTTP response already returns `reasoningSteps` for inspection.
- **Using real AWS Agentcore/Bedrock** – Ensure the AWS CLI works locally (`aws sts get-caller-identity`) and that the target account has Amazon Bedrock + Agentcore access. Then uncomment the SDK import as described above.
