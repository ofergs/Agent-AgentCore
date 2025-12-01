import path from "node:path";
import { promises as fs } from "node:fs";

/**
 * Schema describing the arguments Agentcore will send when it chooses
 * to call the `get_local_weather` tool. Keeping it separate makes it
 * easy to register with Agentcore and to re-use when writing tests.
 */
export const weatherToolSchema = {
  type: "object",
  properties: {
    location: {
      type: "string",
      description: "City or region name to look up. Case insensitive."
    }
  },
  required: ["location"],
  additionalProperties: false
} as const;

export type WeatherToolInput = {
  location: string;
};

export type WeatherToolOutput = {
  location: string;
  conditions: string;
  temperatureC: number;
  humidityPct: number;
  summary: string;
};

const DATA_FILE = path.join(process.cwd(), "data", "sampleWeather.json");

/** Simple in-memory cache so repeated tool calls do not re-read the file. */
let cachedWeather: Array<Omit<WeatherToolOutput, "summary">> | null = null;

async function loadWeatherDataset(): Promise<Array<Omit<WeatherToolOutput, "summary">>> {
  if (!cachedWeather) {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    cachedWeather = JSON.parse(raw);
  }
  return cachedWeather!;
}

/**
 * Tool implementation. In a real project you would call a REST or DynamoDB
 * API here. For clarity we read from a JSON file so everything stays local.
 */
export async function getLocalWeather({ location }: WeatherToolInput): Promise<WeatherToolOutput> {
  if (!location) {
    throw new Error("The weather tool requires a location string");
  }

  const normalized = location.trim().toLowerCase();
  const dataset = await loadWeatherDataset();
  const hit = dataset.find(entry => entry.location.toLowerCase() === normalized);

  if (!hit) {
    throw new Error(`No mock weather data found for ${location}. Try Seattle, New York or San Francisco.`);
  }

  return {
    ...hit,
    summary: `${hit.conditions} • ${hit.temperatureC}°C • humidity ${hit.humidityPct}%`
  };
}

export const weatherToolDefinition = {
  name: "get_local_weather",
  description: "Looks up mock weather data for a city from the local JSON dataset.",
  schema: weatherToolSchema,
  handler: getLocalWeather,
  /**
   * Optional helper that Agentcore can call to guess arguments straight
   * from natural language user input. Keeping this logic close to the
   * tool makes it easy to reuse anywhere else (CLI, tests, etc.).
   */
  autoMatch: (utterance: string) => {
    const weatherRegex = /weather(?:\s+(?:in|for))?\s+([a-z\s]+)/i;
    const match = weatherRegex.exec(utterance);
    if (!match) return null;
    return { location: match[1].trim() };
  }
};
