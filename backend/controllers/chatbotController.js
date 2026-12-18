import Anthropic from "@anthropic-ai/sdk";
import { findAccountById } from "../models/accountModel.js";
import { isChatbotConfigured } from "../config/anthropic.js";
import {
  runChatTurn,
  endSession,
  ChatLimitError,
} from "../services/chatbotService.js";

const MAX_MESSAGE_LENGTH = 1000;
const COOKIE_NAME = "chat_session";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
};

// ------------------------------------------
// SEND A MESSAGE
// POST /api/chat
// ------------------------------------------

// Log the missing-key problem once, not on every request.
let warnedNotConfigured = false;

export function createChatHandler({
  runTurn = runChatTurn,
  findAccount = findAccountById,
  isConfigured = isChatbotConfigured,
} = {}) {
  return async (req, res) => {
    const { message } = req.body || {};

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > MAX_MESSAGE_LENGTH
    ) {
      return res.status(400).json({
        message: `Please enter a message of up to ${MAX_MESSAGE_LENGTH} characters.`,
      });
    }

    if (!isConfigured()) {
      if (!warnedNotConfigured) {
        warnedNotConfigured = true;
        console.error(
          "Chatbot disabled: ANTHROPIC_API_KEY is not set. Add it to backend/.env and restart the server."
        );
      }
      return res.status(503).json({
        message: "The assistant is not available right now.",
      });
    }

    try {
      // A deactivated account chats as a guest.
      const account = req.accountId ? await findAccount(req.accountId) : null;

      const result = await runTurn({
        sessionId: req.cookies?.[COOKIE_NAME] || null,
        accountId: account?.account_id ?? null,
        role: account?.role ?? null,
        message: message.trim(),
      });

      res.cookie(COOKIE_NAME, result.sessionId, {
        ...cookieOptions,
        maxAge: 30 * 60 * 1000,
      });

      return res.json({ reply: result.reply });
    } catch (error) {
      if (error instanceof ChatLimitError) {
        res.clearCookie(COOKIE_NAME, cookieOptions);

        return res.status(409).json({ message: error.message, reset: true });
      }

      if (error instanceof Anthropic.RateLimitError) {
        return res.status(429).json({
          message: "The assistant is busy right now. Please try again in a minute.",
        });
      }

      if (error instanceof Anthropic.AuthenticationError) {
        console.error("Chatbot API key rejected:", error.message);

        return res.status(503).json({
          message: "The assistant is not available right now.",
        });
      }

      if (error instanceof Anthropic.APIError) {
        console.error("Chatbot API error:", error.status, error.message);

        return res.status(502).json({
          message: "The assistant couldn't answer just now. Please try again.",
        });
      }

      console.error("Chatbot error:", error);

      return res.status(500).json({
        message: "The assistant couldn't answer just now. Please try again.",
      });
    }
  };
}

export const sendChatMessage = createChatHandler();

// ------------------------------------------
// START A NEW CHAT
// POST /api/chat/reset
// ------------------------------------------

export const resetChat = (req, res) => {
  const sessionId = req.cookies?.[COOKIE_NAME];

  if (sessionId) endSession(sessionId);

  res.clearCookie(COOKIE_NAME, cookieOptions);

  return res.json({ message: "Chat cleared." });
};
