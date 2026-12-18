import { test } from "node:test";
import assert from "node:assert/strict";

import {
  signalWeight,
  recencyFactor,
  buildTasteProfile,
  popularityScores,
  coReadingScores,
  rankBooks,
  recommendBooks,
  stockStatus,
  MIN_SHARED_READERS,
} from "../services/recommendationService.js";

const NOW = new Date("2026-12-18T00:00:00Z");

// A small catalog: genre 1 = Mystery, 2 = Romance, 3 = Fantasy.
function makeBook(id, overrides = {}) {
  return {
    id,
    title: `Book ${id}`,
    price: 2000,
    stock_quantity: 10,
    author_id: id,
    author: `Author ${id}`,
    genre_id: 1,
    genre: "Mystery & Thriller",
    average_rating: 0,
    total_ratings: 0,
    copies_sold: 0,
    ...overrides,
  };
}

const ROMANCE = { genre_id: 2, genre: "Romance" };
const FANTASY = { genre_id: 3, genre: "Fantasy" };

function emptyProfile() {
  return {
    genre: new Map(),
    author: new Map(),
    interactedBookIds: new Set(),
    positiveBookIds: new Set(),
    signalCount: 0,
  };
}

function rank(catalog, profile = emptyProfile(), options = {}, coReading = new Map()) {
  return rankBooks({
    catalog,
    profile,
    popularity: popularityScores(catalog),
    coReading,
    options,
  });
}

// ------------------------------------------
// Signals and profile
// ------------------------------------------

test("signal weights follow the rating scale, purchases and shelves", () => {
  assert.equal(signalWeight({ kind: "rating", detail: "5" }), 3);
  assert.equal(signalWeight({ kind: "rating", detail: "3" }), 0);
  assert.equal(signalWeight({ kind: "rating", detail: "1" }), -2);
  assert.equal(signalWeight({ kind: "purchase" }), 2);
  assert.equal(signalWeight({ kind: "shelf", detail: "read" }), 1.5);
  assert.equal(signalWeight({ kind: "shelf", detail: "want_to_read" }), 1);
  assert.equal(signalWeight({ kind: "shelf", detail: "unknown" }), 0);
});

test("a signal loses half its weight every 180 days", () => {
  const halfYearAgo = new Date(NOW - 180 * 24 * 60 * 60 * 1000);

  assert.equal(recencyFactor(NOW, NOW), 1);
  assert.ok(Math.abs(recencyFactor(halfYearAgo, NOW) - 0.5) < 1e-9);
  assert.equal(recencyFactor(null, NOW), 1);
});

test("taste profile prefers genres the customer liked and marks disliked ones negative", () => {
  const catalog = [makeBook(1), makeBook(2, ROMANCE)];
  const byId = new Map(catalog.map((book) => [book.id, book]));

  const profile = buildTasteProfile(
    [
      { kind: "rating", bookId: 1, detail: "5", happenedAt: NOW },
      { kind: "rating", bookId: 2, detail: "1", happenedAt: NOW },
    ],
    byId,
    NOW
  );

  assert.equal(profile.genre.get(1), 1);
  assert.ok(profile.genre.get(2) < 0);
  assert.equal(profile.author.get(1), 1); // 5★ = 3 = saturation
  assert.ok(Math.abs(profile.author.get(2) - -2 / 3) < 1e-9);
  assert.deepEqual([...profile.positiveBookIds], [1]);
  assert.deepEqual([...profile.interactedBookIds].sort(), [1, 2]);
});

// ------------------------------------------
// Ranking
// ------------------------------------------

test("books the customer already has are never recommended", () => {
  const catalog = [makeBook(1), makeBook(2), makeBook(3)];
  const profile = { ...emptyProfile(), interactedBookIds: new Set([1, 2]) };

  const ids = rank(catalog, profile).map((book) => book.id);

  assert.deepEqual(ids, [3]);
});

test("out-of-stock books are left out", () => {
  const catalog = [makeBook(1, { stock_quantity: 0 }), makeBook(2)];

  assert.deepEqual(rank(catalog).map((book) => book.id), [2]);
});

test("price limit and genre filters are respected", () => {
  const catalog = [
    makeBook(1, { price: 5000 }),
    makeBook(2, { ...ROMANCE, price: 1500 }),
    makeBook(3, { ...FANTASY, price: 1500 }),
  ];

  assert.deepEqual(rank(catalog, undefined, { maxPrice: 2000 }).map((b) => b.id).sort(), [2, 3]);
  assert.deepEqual(rank(catalog, undefined, { onlyGenres: ["romance"] }).map((b) => b.id), [2]);
  assert.deepEqual(rank(catalog, undefined, { excludeGenres: ["Fantasy"] }).map((b) => b.id).sort(), [1, 2]);
});

test("the customer's favourite genre ranks first", () => {
  const catalog = [makeBook(1), makeBook(2, ROMANCE)];
  const profile = { ...emptyProfile(), genre: new Map([[2, 1]]) };

  const result = rank(catalog, profile);

  assert.equal(result[0].id, 2);
  assert.equal(result[0].reason, "You often enjoy Romance");
});

test("a mood boost changes the ranking and is explained", () => {
  const catalog = [makeBook(1), makeBook(2, FANTASY)];
  const profile = { ...emptyProfile(), genre: new Map([[1, 0.4]]) };

  assert.equal(rank(catalog, profile)[0].id, 1);

  const withMood = rank(catalog, profile, { moodGenres: ["Fantasy"] });

  assert.equal(withMood[0].id, 2);
  assert.match(withMood[0].reason, /mood/);
});

test("a stated mood outranks even a favourite author in another genre", () => {
  const catalog = [makeBook(1, { author_id: 50 }), makeBook(2, ROMANCE)];
  const profile = {
    ...emptyProfile(),
    genre: new Map([[1, 1]]),
    author: new Map([[50, 1]]),
  };

  assert.equal(rank(catalog, profile)[0].id, 1);
  assert.equal(rank(catalog, profile, { moodGenres: ["Romance"] })[0].id, 2);
});

test("at most two books by one author", () => {
  const catalog = [1, 2, 3, 4].map((id) => makeBook(id, { author_id: 99, author: "Same Author" }));
  catalog.push(makeBook(5, { ...ROMANCE }));

  const result = rank(catalog, undefined, { count: 4 });
  const bySameAuthor = result.filter((book) => book.author === "Same Author");

  assert.equal(bySameAuthor.length, 2);
});

test("a list of three or more covers at least two genres", () => {
  const catalog = [1, 2, 3].map((id) => makeBook(id));
  catalog.push(makeBook(4, { ...ROMANCE }));

  const profile = { ...emptyProfile(), genre: new Map([[1, 1]]) };
  const result = rank(catalog, profile, { count: 3 });

  assert.equal(new Set(result.map((book) => book.genre)).size, 2);
});

test("guests get popularity order, highest rated first", () => {
  const catalog = [
    makeBook(1),
    makeBook(2, { average_rating: 5, total_ratings: 10, copies_sold: 4 }),
  ];

  const result = rank(catalog);

  assert.equal(result[0].id, 2);
  assert.equal(result[0].reason, "Rated 5.0★ by 10 readers");
});

test("stock status labels", () => {
  assert.equal(stockStatus(0), "out_of_stock");
  assert.equal(stockStatus(3), "only_3_left");
  assert.equal(stockStatus(20), "in_stock");
});

// ------------------------------------------
// Co-reading privacy threshold
// ------------------------------------------

test("co-reading ignores links shared by fewer than the minimum readers", () => {
  const interactions = [];

  // Two other readers liked book 1 and book 2: below the threshold.
  for (const reader of [10, 11]) {
    interactions.push({ accountId: reader, bookId: 1 }, { accountId: reader, bookId: 2 });
  }

  assert.equal(coReadingScores(new Set([1]), interactions, 99).size, 0);

  // Enough readers: the link counts.
  for (let reader = 12; reader < 12 + MIN_SHARED_READERS; reader++) {
    interactions.push({ accountId: reader, bookId: 1 }, { accountId: reader, bookId: 3 });
  }

  const scores = coReadingScores(new Set([1]), interactions, 99);

  assert.equal(scores.size, 1);
  assert.equal(scores.get(3).because, 1);
});

test("co-reading does not count the customer themselves", () => {
  const interactions = [];

  for (let reader = 1; reader <= 3; reader++) {
    interactions.push({ accountId: reader, bookId: 1 }, { accountId: reader, bookId: 2 });
  }

  // Customer 1 is one of the three, so only two others remain.
  assert.equal(coReadingScores(new Set([1]), interactions, 1).size, 0);
});

// ------------------------------------------
// Entry point
// ------------------------------------------

test("recommendBooks personalises for a customer and falls back for a guest", async () => {
  const catalog = [makeBook(1), makeBook(2, ROMANCE), makeBook(3, ROMANCE)];
  const data = {
    getRecommendationCatalog: async () => catalog,
    getCustomerSignals: async (accountId) => {
      assert.equal(accountId, 7);
      return [{ kind: "shelf", bookId: 2, detail: "read", happenedAt: NOW }];
    },
    getAllPositiveInteractions: async () => [],
  };

  const customer = await recommendBooks({ accountId: 7 }, data);

  assert.equal(customer.personalized, true);
  assert.equal(customer.books[0].id, 3);
  assert.ok(!customer.books.some((book) => book.id === 2));

  const guest = await recommendBooks({ accountId: null }, {
    ...data,
    getCustomerSignals: async () => assert.fail("guests have no signals"),
  });

  assert.equal(guest.personalized, false);
  assert.equal(guest.books.length, 3);
});

test("titles named in the chat steer suggestions without being recommended back", async () => {
  const catalog = [makeBook(1, FANTASY), makeBook(2, FANTASY), makeBook(3)];
  const data = {
    getRecommendationCatalog: async () => catalog,
    getCustomerSignals: async () => [],
    getAllPositiveInteractions: async () => [],
  };

  const result = await recommendBooks({ accountId: null, seedBookIds: [1] }, data);

  assert.equal(result.books[0].id, 2);
  assert.ok(!result.books.some((book) => book.id === 1));
});
