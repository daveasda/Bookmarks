import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import Anthropic from "@anthropic-ai/sdk";

import { createChatHandler } from "../controllers/chatbotController.js";
import { ChatLimitError } from "../services/chatbotService.js";
import {
  createChatRateLimit,
  resetChatRateLimit,
} from "../middleware/chatRateLimit.js";

function fakeRes() {
  return {
    statusCode: 200,
    body: null,
    cookies: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    cookie(name, value) {
      this.cookies[name] = value;
    },
    clearCookie(name) {
      this.cookies[name] = null;
    },
  };
}

const configured = () => true;

// ------------------------------------------
// Controller
// ------------------------------------------

test("empty and over-long messages are rejected", async () => {
  const handler = createChatHandler({
    runTurn: async () => assert.fail("should not run"),
    isConfigured: configured,
  });

  for (const message of [undefined, "", "   ", "x".repeat(1001), 42]) {
    const res = fakeRes();
    await handler({ body: { message }, cookies: {} }, res);
    assert.equal(res.statusCode, 400);
  }
});

test("returns 503 when no API key is configured", async () => {
  const res = fakeRes();
  const handler = createChatHandler({ isConfigured: () => false });

  await handler({ body: { message: "hi" }, cookies: {} }, res);

  assert.equal(res.statusCode, 503);
});

test("passes the logged-in account and saves the chat cookie", async () => {
  let received;
  const handler = createChatHandler({
    isConfigured: configured,
    findAccount: async () => ({ account_id: 7, role: "customer" }),
    runTurn: async (args) => {
      received = args;
      return { sessionId: "abc", reply: "Hello!" };
    },
  });
  const res = fakeRes();

  await handler({ accountId: 7, body: { message: " hi " }, cookies: { chat_session: "old" } }, res);

  assert.deepEqual(received, { sessionId: "old", accountId: 7, role: "customer", message: "hi" });
  assert.equal(res.cookies.chat_session, "abc");
  assert.deepEqual(res.body, { reply: "Hello!" });
});

test("a deactivated account chats as a guest", async () => {
  let received;
  const handler = createChatHandler({
    isConfigured: configured,
    findAccount: async () => undefined,
    runTurn: async (args) => {
      received = args;
      return { sessionId: "abc", reply: "ok" };
    },
  });

  await handler({ accountId: 7, body: { message: "hi" }, cookies: {} }, fakeRes());

  assert.equal(received.accountId, null);
});

test("a too-long chat asks the visitor to start again", async () => {
  const res = fakeRes();
  const handler = createChatHandler({
    isConfigured: configured,
    runTurn: async () => {
      throw new ChatLimitError("This chat is getting long.");
    },
  });

  await handler({ body: { message: "hi" }, cookies: { chat_session: "abc" } }, res);

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.reset, true);
  assert.equal(res.cookies.chat_session, null);
});

test("Claude API errors become friendly messages", async () => {
  const cases = [
    [new Anthropic.RateLimitError(429, {}, "rate limited", new Headers()), 429],
    [new Anthropic.AuthenticationError(401, {}, "bad key", new Headers()), 503],
    [new Anthropic.InternalServerError(500, {}, "boom", new Headers()), 502],
    [new Error("database down"), 500],
  ];

  for (const [error, status] of cases) {
    const res = fakeRes();
    const handler = createChatHandler({
      isConfigured: configured,
      runTurn: async () => {
        throw error;
      },
    });

    await handler({ body: { message: "hi" }, cookies: {} }, res);

    assert.equal(res.statusCode, status);
    assert.ok(!JSON.stringify(res.body).includes("bad key"));
  }
});

// ------------------------------------------
// Rate limit
// ------------------------------------------

beforeEach(() => resetChatRateLimit());

test("each visitor is limited, and the limit resets after the window", () => {
  let time = 0;
  const limit = createChatRateLimit({ windowMs: 1000, perVisitor: 2, siteWide: 100, now: () => time });
  const req = { headers: { "x-forwarded-for": "1.2.3.4, 10.0.0.1" }, ip: "10.0.0.1" };

  const results = [];

  for (let i = 0; i < 3; i++) {
    const res = fakeRes();
    let passed = false;
    limit(req, res, () => {
      passed = true;
    });
    results.push(passed ? "ok" : res.statusCode);
  }

  assert.deepEqual(results, ["ok", "ok", 429]);

  // A different visitor is not affected.
  let otherPassed = false;
  limit({ headers: { "x-forwarded-for": "5.6.7.8" } }, fakeRes(), () => {
    otherPassed = true;
  });
  assert.equal(otherPassed, true);

  time = 2000;
  let laterPassed = false;
  limit(req, fakeRes(), () => {
    laterPassed = true;
  });
  assert.equal(laterPassed, true);
});

test("the site-wide limit applies across visitors", () => {
  const limit = createChatRateLimit({ windowMs: 1000, perVisitor: 10, siteWide: 2, now: () => 0 });
  let passed = 0;

  for (const ip of ["1.1.1.1", "2.2.2.2", "3.3.3.3"]) {
    limit({ headers: {}, ip }, fakeRes(), () => passed++);
  }

  assert.equal(passed, 2);
});
