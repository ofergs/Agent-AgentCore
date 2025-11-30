import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

import { createWeatherAgent } from "../agents/weatherAgent";

async function main() {
  const agent = createWeatherAgent();
  const rl = readline.createInterface({ input, output });

  console.log("\n🌤️  AWS Agentcore demo CLI\nType 'exit' to quit. Try: what's the weather in Seattle?\n");

  for (;;) {
    const userMessage = await rl.question("You › ");
    if (!userMessage.trim()) continue;
    if (["exit", "quit"].includes(userMessage.trim().toLowerCase())) {
      break;
    }

    try {
      const response = await agent.run(userMessage);
      if (response.toolInvocations.length > 0) {
        console.log("\nTool calls:");
        response.toolInvocations.forEach(invocation => {
          console.log(`  • ${invocation.name}(${JSON.stringify(invocation.arguments)})`);
        });
      }

      if (process.env.AGENTCORE_SHOW_REASONING === "true") {
        console.log("\nReasoning trace:");
        response.reasoningSteps.forEach(step => console.log(`  - ${step}`));
      }

      console.log("\nAgent ›", response.finalResponse, "\n");
    } catch (error) {
      console.error("Something went wrong:", error);
    }
  }

  rl.close();
}

main().catch(err => {
  console.error("Fatal error", err);
  process.exit(1);
});
