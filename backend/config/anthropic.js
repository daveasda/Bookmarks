import Anthropic from "@anthropic-ai/sdk";
import dotenv from "dotenv";

dotenv.config();

// Cheapest current Claude model by default; override with ANTHROPIC_MODEL.
export const CHAT_MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

// "low" suits short chat replies on Haiku 5.5; override with ANTHROPIC_EFFORT.
export const CHAT_EFFORT = process.env.ANTHROPIC_EFFORT || "low";

let client = null;

// Create the client on first use so the server can still start
// (and the rest of the shop keeps working) without an API key.
export function getAnthropicClient() {
  if (!client) {
    client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      timeout: 60 * 1000,
      maxRetries: 2,
    });
  }

  return client;
}

export function isChatbotConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}
