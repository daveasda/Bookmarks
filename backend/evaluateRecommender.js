// Offline check for the recommender (read-only, no Claude API calls).
// For each customer with at least 3 books on their shelves, hide one
// book they read, and see whether the recommender puts it in their
// top 10. Run: node evaluateRecommender.js
//
// With very few customers this is a sanity check, not a measure of
// quality; re-run it as the store gets more readers.

import pool from "./config/db.js";
import {
  getRecommendationCatalog,
  getCustomerSignals,
  getAllPositiveInteractions,
} from "./models/recommendationModel.js";
import { recommendBooks } from "./services/recommendationService.js";

const TOP_K = 10;

async function evaluate() {
  const [catalog, interactions] = await Promise.all([
    getRecommendationCatalog(),
    getAllPositiveInteractions(),
  ]);

  const customers = await pool.query(`
    SELECT account_id
    FROM reading_tracker
    GROUP BY account_id
    HAVING COUNT(*) >= 3
  `);

  let tested = 0;
  let hits = 0;

  for (const { account_id } of customers.rows) {
    const accountId = Number(account_id);
    const signals = await getCustomerSignals(accountId);

    // Hide the most recently read book and everything said about it.
    const hidden = signals
      .filter((signal) => signal.kind === "shelf" && signal.detail === "read")
      .sort((a, b) => b.happenedAt - a.happenedAt)[0];

    if (!hidden) continue;

    const result = await recommendBooks(
      { accountId, count: TOP_K, includeOutOfStock: true },
      {
        getRecommendationCatalog: async () => catalog,
        getCustomerSignals: async () =>
          signals.filter((signal) => signal.bookId !== hidden.bookId),
        getAllPositiveInteractions: async () =>
          interactions.filter(
            (row) => !(row.accountId === accountId && row.bookId === hidden.bookId)
          ),
      }
    );

    const rank = result.books.findIndex((book) => book.id === hidden.bookId);

    tested++;
    if (rank !== -1) hits++;

    console.log(
      `Customer ${accountId}: hidden book ${hidden.bookId} ` +
        (rank === -1 ? `not in top ${TOP_K}` : `ranked #${rank + 1}`)
    );
  }

  const randomChance = Math.min(1, TOP_K / Math.max(1, catalog.length));

  console.log(
    `\nHit rate @${TOP_K}: ${hits}/${tested}` +
      (tested ? ` (${Math.round((hits / tested) * 100)}%)` : "") +
      `. Random picks would score about ${Math.round(randomChance * 100)}%.`
  );
}

evaluate()
  .catch((error) => {
    console.error("Evaluation failed:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
