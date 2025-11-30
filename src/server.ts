import express from "express";
import type { Request, Response } from "express";

import { createWeatherAgent } from "../agents/weatherAgent";

const app = express();
const agent = createWeatherAgent();

app.use(express.json());

app.get("/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/query", async (req: Request, res: Response) => {
  const prompt = req.body?.prompt;
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Body must include a string 'prompt'" });
  }

  try {
    const response = await agent.run(prompt);
    return res.json({
      prompt,
      answer: response.finalResponse,
      toolInvocations: response.toolInvocations,
      reasoning: response.reasoningSteps
    });
  } catch (error) {
    console.error("Failed to process request", error);
    return res.status(500).json({ error: "Agent execution failed", details: (error as Error).message });
  }
});

const port = Number(process.env.PORT ?? 3333);

app.listen(port, () => {
  console.log(`HTTP adapter listening on http://localhost:${port}`);
});
