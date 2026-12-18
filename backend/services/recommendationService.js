import {
  getRecommendationCatalog,
  getCustomerSignals,
  getAllPositiveInteractions,
} from "../models/recommendationModel.js";

// ==========================================
// SETTINGS
// A content-based taste model: what a customer has rated, bought
// and shelved is turned into genre and author preferences, then
// every unread book is scored against them.
// ==========================================

// How much each signal says about a customer's taste.
export const SIGNAL_WEIGHTS = {
  rating: { 5: 3, 4: 2, 3: 0, 2: -1, 1: -2 },
  purchase: 2,
  shelf: { read: 1.5, currently_reading: 1.5, want_to_read: 1 },
  seed: 2, // a book the customer named in the chat (not saved)
};

// A signal loses half its weight every 180 days.
export const HALF_LIFE_DAYS = 180;

// How the final score is blended. Author counts most: in the store's
// data, the book a customer reads next is most often by an author they
// already read (the next book in a series). Chosen by the leave-one-out
// check in evaluateRecommender.js; re-run it as the data grows.
export const SCORE_WEIGHTS = {
  genre: 0.2,
  author: 0.6,
  coReading: 0.1,
  popularity: 0.1,
};

// Equal to all the weights above together, so when the customer
// describes a mood, books in those genres always come first and
// their taste decides the order among them.
export const MOOD_BOOST = 1;

// Author preference reaches its maximum at this much positive weight
// (about one 5-star rating, or a purchase plus a finished read).
export const AUTHOR_SATURATION = 3;

// A "readers who liked X also liked Y" link only counts when at least
// this many other customers share it, so no single customer's shelf
// can be worked out from a recommendation.
export const MIN_SHARED_READERS = 3;

export const MAX_PER_AUTHOR = 2;
export const LOW_STOCK = 5;

// ==========================================
// 1. SIGNALS -> TASTE PROFILE
// ==========================================

export function signalWeight(signal) {
  if (signal.kind === "rating") {
    return SIGNAL_WEIGHTS.rating[Number(signal.detail)] ?? 0;
  }

  if (signal.kind === "purchase") return SIGNAL_WEIGHTS.purchase;
  if (signal.kind === "shelf") return SIGNAL_WEIGHTS.shelf[signal.detail] ?? 0;
  if (signal.kind === "seed") return SIGNAL_WEIGHTS.seed;

  return 0;
}

export function recencyFactor(happenedAt, now = new Date()) {
  if (!happenedAt) return 1;

  const ageDays = Math.max(0, (now - happenedAt) / (24 * 60 * 60 * 1000));

  return Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
}

// Scale every value into the range -1..1 by the largest absolute value.
function normalize(map) {
  const largest = Math.max(0, ...[...map.values()].map(Math.abs));

  if (largest === 0) return new Map();

  return new Map([...map].map(([key, value]) => [key, value / largest]));
}

export function buildTasteProfile(signals, catalogById, now = new Date()) {
  const bookWeights = new Map();
  const interactedBookIds = new Set();

  for (const signal of signals) {
    interactedBookIds.add(signal.bookId);

    const weight = signalWeight(signal) * recencyFactor(signal.happenedAt, now);

    bookWeights.set(
      signal.bookId,
      (bookWeights.get(signal.bookId) || 0) + weight
    );
  }

  const genreTotals = new Map();
  const authorTotals = new Map();

  for (const [bookId, weight] of bookWeights) {
    const book = catalogById.get(bookId);

    // A signal for a book that is no longer sold still counts as "seen",
    // but cannot describe a genre or author we can look up.
    if (!book) continue;

    genreTotals.set(book.genre_id, (genreTotals.get(book.genre_id) || 0) + weight);
    authorTotals.set(book.author_id, (authorTotals.get(book.author_id) || 0) + weight);
  }

  const positiveBookIds = new Set(
    [...bookWeights].filter(([, weight]) => weight > 0).map(([bookId]) => bookId)
  );

  // Genres compare against each other (what share of their reading);
  // authors use a fixed scale, so one long series does not drown out
  // every other author the customer likes.
  const author = new Map(
    [...authorTotals].map(([authorId, total]) => [
      authorId,
      Math.max(-1, Math.min(1, total / AUTHOR_SATURATION)),
    ])
  );

  return {
    genre: normalize(genreTotals),
    author,
    interactedBookIds,
    positiveBookIds,
    signalCount: signals.length,
  };
}

// ==========================================
// 2. POPULARITY
// A rating average pulled towards 3.5 until a book has several
// ratings, blended with how many copies have sold.
// ==========================================

const PRIOR_RATING = 3.5;
const PRIOR_WEIGHT = 5;

export function popularityScores(catalog) {
  const maxSold = Math.max(0, ...catalog.map((book) => book.copies_sold));
  const scores = new Map();

  for (const book of catalog) {
    const adjustedRating =
      (PRIOR_RATING * PRIOR_WEIGHT + book.average_rating * book.total_ratings) /
      (PRIOR_WEIGHT + book.total_ratings);

    const ratingScore = (adjustedRating - 1) / 4;
    const salesScore = maxSold > 0
      ? Math.log1p(book.copies_sold) / Math.log1p(maxSold)
      : 0;

    scores.set(book.id, 0.6 * ratingScore + 0.4 * salesScore);
  }

  return scores;
}

// ==========================================
// 3. "READERS WHO LIKED X ALSO LIKED Y"
// ==========================================

export function coReadingScores(likedBookIds, interactions, accountId = null) {
  const booksByReader = new Map();

  for (const { accountId: readerId, bookId } of interactions) {
    if (readerId === accountId) continue;

    if (!booksByReader.has(readerId)) booksByReader.set(readerId, new Set());
    booksByReader.get(readerId).add(bookId);
  }

  // For each candidate, count readers who also liked one of our books.
  const shared = new Map(); // candidateId -> Map(likedId -> readers)

  for (const books of booksByReader.values()) {
    const likedHere = [...likedBookIds].filter((id) => books.has(id));

    if (likedHere.length === 0) continue;

    for (const candidateId of books) {
      if (likedBookIds.has(candidateId)) continue;

      if (!shared.has(candidateId)) shared.set(candidateId, new Map());

      const counts = shared.get(candidateId);

      for (const likedId of likedHere) {
        counts.set(likedId, (counts.get(likedId) || 0) + 1);
      }
    }
  }

  const raw = new Map();

  for (const [candidateId, counts] of shared) {
    let total = 0;
    let because = null;
    let bestCount = 0;

    for (const [likedId, readers] of counts) {
      if (readers < MIN_SHARED_READERS) continue;

      total += readers;

      if (readers > bestCount) {
        bestCount = readers;
        because = likedId;
      }
    }

    if (total > 0) raw.set(candidateId, { total, because });
  }

  const largest = Math.max(0, ...[...raw.values()].map((entry) => entry.total));
  const scores = new Map();

  for (const [candidateId, entry] of raw) {
    scores.set(candidateId, {
      score: entry.total / largest,
      because: entry.because,
    });
  }

  return scores;
}

// ==========================================
// 4. RANKING
// ==========================================

const lower = (value) => String(value).trim().toLowerCase();

export function stockStatus(stockQuantity) {
  if (stockQuantity <= 0) return "out_of_stock";
  if (stockQuantity <= LOW_STOCK) return `only_${stockQuantity}_left`;

  return "in_stock";
}

function explain(book, parts, catalogById) {
  if (parts.mood > 0) {
    return `Fits the mood you described (${book.genre})`;
  }

  const personal = [
    { value: parts.author, text: `You've enjoyed books by ${book.author}` },
    { value: parts.genre, text: `You often enjoy ${book.genre}` },
    {
      value: parts.coReading,
      text: parts.becauseTitle
        ? `Readers who liked ${parts.becauseTitle} also chose this`
        : null,
    },
  ].filter((part) => part.value > 0 && part.text);

  if (personal.length) {
    return personal.sort((a, b) => b.value - a.value)[0].text;
  }

  if (book.total_ratings >= 2 && book.average_rating >= 4) {
    return `Rated ${book.average_rating.toFixed(1)}★ by ${book.total_ratings} readers`;
  }

  if (book.copies_sold > 0) return `A popular choice in ${book.genre}`;

  return `A pick from our ${book.genre} shelf`;
}

export function rankBooks({
  catalog,
  profile,
  popularity,
  coReading,
  options = {},
}) {
  const {
    moodGenres = [],
    excludeGenres = [],
    onlyGenres = [],
    maxPrice = null,
    count = 5,
    includeOutOfStock = false,
  } = options;

  const mood = new Set(moodGenres.map(lower));
  const excluded = new Set(excludeGenres.map(lower));
  const only = new Set(onlyGenres.map(lower));
  const catalogById = new Map(catalog.map((book) => [book.id, book]));

  const scored = [];

  for (const book of catalog) {
    if (profile.interactedBookIds.has(book.id)) continue;
    if (!includeOutOfStock && book.stock_quantity <= 0) continue;
    if (maxPrice != null && book.price > maxPrice) continue;
    if (excluded.has(lower(book.genre))) continue;
    if (only.size && !only.has(lower(book.genre))) continue;

    const co = coReading.get(book.id);

    const parts = {
      genre: profile.genre.get(book.genre_id) || 0,
      author: profile.author.get(book.author_id) || 0,
      coReading: co?.score || 0,
      popularity: popularity.get(book.id) || 0,
      mood: mood.has(lower(book.genre)) ? 1 : 0,
      becauseTitle: co?.because ? catalogById.get(co.because)?.title : null,
    };

    const score =
      SCORE_WEIGHTS.genre * parts.genre +
      SCORE_WEIGHTS.author * parts.author +
      SCORE_WEIGHTS.coReading * parts.coReading +
      SCORE_WEIGHTS.popularity * parts.popularity +
      MOOD_BOOST * parts.mood;

    scored.push({ book, score, parts });
  }

  scored.sort((a, b) => b.score - a.score || a.book.id - b.book.id);

  // Variety: at most MAX_PER_AUTHOR books by one author.
  const picked = [];
  const perAuthor = new Map();

  for (const entry of scored) {
    if (picked.length >= count) break;

    const authorCount = perAuthor.get(entry.book.author_id) || 0;

    if (authorCount >= MAX_PER_AUTHOR) continue;

    perAuthor.set(entry.book.author_id, authorCount + 1);
    picked.push(entry);
  }

  // Variety: unless the customer limited the genres, make sure a list
  // of three or more books covers at least two genres.
  if (!only.size && picked.length >= 3) {
    const genres = new Set(picked.map((entry) => entry.book.genre_id));

    if (genres.size === 1) {
      const other = scored.find(
        (entry) =>
          !genres.has(entry.book.genre_id) &&
          (perAuthor.get(entry.book.author_id) || 0) < MAX_PER_AUTHOR
      );

      if (other) picked[picked.length - 1] = other;
    }
  }

  return picked.map(({ book, score, parts }) => ({
    id: book.id,
    title: book.title,
    author: book.author,
    genre: book.genre,
    price: book.price,
    stock_status: stockStatus(book.stock_quantity),
    average_rating: book.total_ratings ? Number(book.average_rating.toFixed(2)) : null,
    total_ratings: book.total_ratings,
    score: Number(score.toFixed(3)),
    reason: explain(book, parts, catalogById),
    link: `/book/${book.id}`,
  }));
}

// ==========================================
// 5. ENTRY POINT
// accountId may be null (guest). seedBookIds are books the customer
// mentioned in the chat; they shape this answer only.
// ==========================================

export async function recommendBooks(
  { accountId = null, seedBookIds = [], ...options } = {},
  data = {
    getRecommendationCatalog,
    getCustomerSignals,
    getAllPositiveInteractions,
  }
) {
  const [catalog, signals, interactions] = await Promise.all([
    data.getRecommendationCatalog(),
    accountId ? data.getCustomerSignals(accountId) : [],
    data.getAllPositiveInteractions(),
  ]);

  const catalogById = new Map(catalog.map((book) => [book.id, book]));

  const allSignals = [
    ...signals,
    ...seedBookIds.map((bookId) => ({ kind: "seed", bookId, happenedAt: null })),
  ];

  const profile = buildTasteProfile(allSignals, catalogById);

  return {
    personalized: profile.signalCount > 0,
    books: rankBooks({
      catalog,
      profile,
      popularity: popularityScores(catalog),
      coReading: coReadingScores(profile.positiveBookIds, interactions, accountId),
      options,
    }),
  };
}
