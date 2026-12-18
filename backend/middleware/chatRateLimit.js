// Simple in-memory limits for the chatbot, which costs money per message.
// Per visitor: 20 messages per 10 minutes. Whole site: 300 per 10 minutes.

const WINDOW_MS = 10 * 60 * 1000;
const PER_VISITOR = 20;
const SITE_WIDE = 300;

const visitors = new Map();
let siteHits = [];

// Render (and most hosts) put the visitor's address first in X-Forwarded-For.
export function visitorKey(req) {
  if (req.accountId) return `account:${req.accountId}`;

  const forwarded = req.headers["x-forwarded-for"];
  const ip = typeof forwarded === "string" && forwarded.trim()
    ? forwarded.split(",")[0].trim()
    : req.ip;

  return `ip:${ip}`;
}

export function createChatRateLimit({
  windowMs = WINDOW_MS,
  perVisitor = PER_VISITOR,
  siteWide = SITE_WIDE,
  now = () => Date.now(),
} = {}) {
  return (req, res, next) => {
    const time = now();
    const since = time - windowMs;
    const key = visitorKey(req);

    siteHits = siteHits.filter((hit) => hit > since);

    const hits = (visitors.get(key) || []).filter((hit) => hit > since);

    if (hits.length >= perVisitor || siteHits.length >= siteWide) {
      visitors.set(key, hits);

      return res.status(429).json({
        message: "You're sending messages too quickly. Please wait a few minutes and try again.",
      });
    }

    hits.push(time);
    siteHits.push(time);
    visitors.set(key, hits);

    // Forget visitors who have gone quiet.
    if (visitors.size > 5000) {
      for (const [visitor, times] of visitors) {
        if (!times.some((hit) => hit > since)) visitors.delete(visitor);
      }
    }

    next();
  };
}

// For tests.
export function resetChatRateLimit() {
  visitors.clear();
  siteHits = [];
}

export const chatRateLimit = createChatRateLimit();
