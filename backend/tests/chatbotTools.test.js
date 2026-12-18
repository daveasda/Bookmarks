import { test } from "node:test";
import assert from "node:assert/strict";

import {
  buildToolDefinitions,
  executeTool,
  ToolInputError,
} from "../services/chatbotTools.js";

const GENRES = ["Fantasy", "Mystery & Thriller", "Romance"];

function fakeData(overrides = {}) {
  return {
    searchCatalog: async () => [],
    findCatalogBook: async () => null,
    findBookIdsByTitles: async () => [],
    findChatOrders: async () => [],
    recommendBooks: async () => ({ personalized: false, books: [] }),
    ...overrides,
  };
}

const guest = { accountId: null, role: null, genreNames: GENRES };
const customer = { accountId: 7, role: "customer", genreNames: GENRES };

test("tool definitions limit genres to the store's real genres", () => {
  const tools = buildToolDefinitions(GENRES);
  const recommend = tools.find((tool) => tool.name === "recommend_books");

  assert.deepEqual(tools.map((tool) => tool.name), [
    "search_books",
    "get_book_details",
    "recommend_books",
    "get_my_orders",
  ]);
  assert.deepEqual(recommend.input_schema.properties.mood_genres.items.enum, GENRES);
});

test("search_books passes clean filters and formats results", async () => {
  let received;
  const data = fakeData({
    searchCatalog: async (filters) => {
      received = filters;
      return [{ id: 4, title: "Dune", author: "Frank Herbert", genre: "Fantasy", price: 3000, stock_quantity: 2 }];
    },
  });

  const result = JSON.parse(
    await executeTool("search_books", { text: " dune ", max_price: 4000, in_stock_only: true }, guest, data)
  );

  assert.deepEqual(received, {
    text: "dune",
    genre: null,
    author: null,
    maxPrice: 4000,
    inStockOnly: true,
    limit: 8,
  });
  assert.deepEqual(result.results[0], {
    id: 4,
    title: "Dune",
    author: "Frank Herbert",
    genre: "Fantasy",
    price_lkr: 3000,
    stock_status: "only_2_left",
    link: "/book/4",
  });
});

test("bad tool input is rejected with a ToolInputError", async () => {
  const data = fakeData();

  await assert.rejects(executeTool("get_book_details", { book_id: "1; DROP" }, guest, data), ToolInputError);
  await assert.rejects(executeTool("search_books", { max_price: -5 }, guest, data), ToolInputError);
  await assert.rejects(executeTool("search_books", { genre: "Cooking" }, guest, data), ToolInputError);
  await assert.rejects(executeTool("recommend_books", { count: 50 }, guest, data), ToolInputError);
  await assert.rejects(executeTool("recommend_books", { mood_genres: ["Poetry"] }, guest, data), ToolInputError);
  await assert.rejects(executeTool("delete_everything", {}, guest, data), ToolInputError);
});

test("get_my_orders asks guests to log in", async () => {
  const data = fakeData({
    findChatOrders: async () => assert.fail("guests must not load orders"),
  });

  const result = JSON.parse(await executeTool("get_my_orders", {}, guest, data));

  assert.match(result.error, /log in/);
});

test("get_my_orders always uses the logged-in account, never model input", async () => {
  let usedAccount;
  const data = fakeData({
    findChatOrders: async (accountId) => {
      usedAccount = accountId;
      return [{ order_id: 3, placed_at: "2026-12-01", status: "dispatched", delivery_method: "home", total: 3950, items: [{ book_id: 4, title: "Dune", quantity: 1 }] }];
    },
  });

  const result = JSON.parse(
    await executeTool("get_my_orders", { account_id: 1 }, customer, data)
  );

  assert.equal(usedAccount, 7);
  assert.equal(result.orders[0].status, "dispatched");
  assert.equal(result.orders[0].total_lkr, 3950);
  assert.deepEqual(result.orders[0].books, [{ title: "Dune", quantity: 1, link: "/book/4" }]);
});

test("recommend_books personalises only for customers and resolves liked titles", async () => {
  const calls = [];
  const data = fakeData({
    findBookIdsByTitles: async (titles) => {
      assert.deepEqual(titles, ["Gone Girl"]);
      return [12];
    },
    recommendBooks: async (options) => {
      calls.push(options);
      return {
        personalized: true,
        books: [{ id: 5, title: "Rebecca", author: "Daphne du Maurier", genre: "Mystery & Thriller", price: 2500, stock_status: "in_stock", average_rating: null, reason: "Fits the mood you described (Mystery & Thriller)", link: "/book/5" }],
      };
    },
  });

  const input = { mood_genres: ["Mystery & Thriller"], liked_titles: ["Gone Girl"], max_price: 3000 };

  const result = JSON.parse(await executeTool("recommend_books", input, customer, data));
  await executeTool("recommend_books", input, { ...customer, role: "admin" }, data);

  assert.equal(calls[0].accountId, 7);
  assert.deepEqual(calls[0].seedBookIds, [12]);
  assert.equal(calls[0].maxPrice, 3000);
  assert.equal(calls[0].count, 5);
  assert.equal(calls[1].accountId, null);
  assert.equal(result.books[0].link, "/book/5");
});
