import express from "express";

import { optionalAuth } from "../middleware/authMiddleware.js";
import { chatRateLimit } from "../middleware/chatRateLimit.js";
import {
  sendChatMessage,
  resetChat,
} from "../controllers/chatbotController.js";

const router = express.Router();

// Guests and logged-in users can chat; logged-in customers get
// personalised suggestions and can ask about their own orders.
router.post("/", optionalAuth, chatRateLimit, sendChatMessage);

// Clear the conversation and start again
router.post("/reset", resetChat);

export default router;
