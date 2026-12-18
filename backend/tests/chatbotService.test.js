import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

import {
  runChatTurn,
  resetSessions,
  getOrCreateSession,
  ChatLimitError,
} from "../services/chatbotService.js";
import { ToolInputError } from "../services/chatbotTools.js";

const TOOLS = { tools: [], genreNames: ["Fantasy"] };

// A fake Anthropic client that returns the given responses in order
// and records each request.
function fakeClient(responses) {
  const requests = [];

  return {
    requests,
    messages: {
      create: async (params) => {
        requests.push(structuredClone(params));
        const next = responses.shift();
        if (!next) throw new Error("No more fake responses");
        return next;
      },
    },
  };
}

const text = (value) => ({ type: "text", text: value });
const thinking = { type: "thinking", thinking: "", signature: "sig" };

beforeEach(() => resetSessions());

test("a plain answer is returned and saved to the conversation", async () => {
  const client = fakeClient([
    { stop_reason: "end_turn", content: [thinking, text("Delivery is Rs. 450.")] },
  ]);

  const result = await runChatTurn(
    { sessionId: null, message: "How much is delivery?" },
    { client, tools: TOOLS, executeTool: async () => assert.fail("no tools") }
  );

  assert.equal(result.reply, "Delivery is Rs. 450.");
  assert.equal(client.requests[0].model, "claude-haiku-5-5");
  assert.deepEqual(client.requests[0].output_config, { effort: "low" });
  assert.equal(client.requests[0].temperature, undefined);
  assert.match(client.requests[0].messages[0].content, /guest/);

  // The next turn replays the saved history, thinking block included.
  const followUp = fakeClient([{ stop_reason: "end_turn", content: [text("Sure.")] }]);

  await runChatTurn(
    { sessionId: result.sessionId, message: "Thanks" },
    { client: followUp, tools: TOOLS }
  );

  const sent = followUp.requests[0].messages;

  assert.equal(sent.length, 3);
  assert.deepEqual(sent[1].content, [thinking, text("Delivery is Rs. 450.")]);
});

test("tool calls run with the logged-in account and their results are sent back", async () => {
  const client = fakeClient([
    {
      stop_reason: "tool_use",
      content: [
        thinking,
        { type: "tool_use", id: "t1", name: "get_my_orders", input: {} },
        { type: "tool_use", id: "t2", name: "search_books", input: { text: "dune" } },
      ],
    },
    { stop_reason: "end_turn", content: [text("Your order is on its way.")] },
  ]);

  const toolCalls = [];

  const result = await runChatTurn(
    { sessionId: null, accountId: 7, role: "customer", message: "Where is my order?" },
    {
      client,
      tools: TOOLS,
      executeTool: async (name, input, context) => {
        toolCalls.push({ name, accountId: context.accountId });
        return JSON.stringify({ ok: name });
      },
    }
  );

  assert.equal(result.reply, "Your order is on its way.");
  assert.deepEqual(toolCalls, [
    { name: "get_my_orders", accountId: 7 },
    { name: "search_books", accountId: 7 },
  ]);

  // Both results go back together in one user message.
  const second = client.requests[1].messages;
  const results = second[second.length - 1];

  assert.equal(results.role, "user");
  assert.deepEqual(results.content.map((block) => block.tool_use_id), ["t1", "t2"]);
});

test("bad tool input is reported to the model as an error result", async () => {
  const client = fakeClient([
    {
      stop_reason: "tool_use",
      content: [{ type: "tool_use", id: "t1", name: "get_book_details", input: { book_id: -1 } }],
    },
    { stop_reason: "end_turn", content: [text("Which book did you mean?")] },
  ]);

  await runChatTurn(
    { sessionId: null, message: "Tell me about book -1" },
    {
      client,
      tools: TOOLS,
      executeTool: async () => {
        throw new ToolInputError("book_id must be a positive whole number.");
      },
    }
  );

  const sent = client.requests[1].messages;
  const result = sent[sent.length - 1].content[0];

  assert.equal(result.is_error, true);
  assert.match(result.content, /positive whole number/);
});

test("a refusal returns a polite reply and is not saved", async () => {
  const client = fakeClient([
    { stop_reason: "refusal", stop_details: { type: "refusal", category: "general_harms" }, content: [] },
  ]);

  const result = await runChatTurn(
    { sessionId: null, message: "something off-topic" },
    { client, tools: TOOLS }
  );

  assert.match(result.reply, /can't help with that/);
  assert.equal(getOrCreateSession(result.sessionId, null).messages.length, 0);
});

test("tool rounds are capped", async () => {
  const loop = () => ({
    stop_reason: "tool_use",
    content: [{ type: "tool_use", id: "t", name: "search_books", input: {} }],
  });
  const client = fakeClient(Array.from({ length: 10 }, loop));

  const result = await runChatTurn(
    { sessionId: null, message: "loop" },
    { client, tools: TOOLS, executeTool: async () => "{}" }
  );

  assert.equal(client.requests.length, 6);
  assert.match(result.reply, /couldn't finish/);
});

test("a conversation is not shared with a different account", async () => {
  const client = fakeClient([
    { stop_reason: "end_turn", content: [text("Hi guest")] },
    { stop_reason: "end_turn", content: [text("Hi customer")] },
  ]);

  const first = await runChatTurn({ sessionId: null, message: "hi" }, { client, tools: TOOLS });
  const second = await runChatTurn(
    { sessionId: first.sessionId, accountId: 7, role: "customer", message: "hi again" },
    { client, tools: TOOLS }
  );

  assert.notEqual(second.sessionId, first.sessionId);
  assert.equal(client.requests[1].messages.length, 1);
});

test("very long conversations must be restarted", async () => {
  const responses = Array.from({ length: 20 }, () => ({ stop_reason: "end_turn", content: [text("ok")] }));
  const client = fakeClient(responses);

  let sessionId = null;

  for (let turn = 0; turn < 20; turn++) {
    ({ sessionId } = await runChatTurn({ sessionId, message: `m${turn}` }, { client, tools: TOOLS }));
  }

  await assert.rejects(
    runChatTurn({ sessionId, message: "one more" }, { client, tools: TOOLS }),
    ChatLimitError
  );
});
