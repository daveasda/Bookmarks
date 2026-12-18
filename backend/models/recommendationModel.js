import pool from "../config/db.js";

// ==========================================
// 1. CANDIDATE CATALOG
// Every active book with the fields the recommender scores on,
// plus its rating and sales figures for popularity.
// ==========================================

export async function getRecommendationCatalog() {
  const result = await pool.query(`
    SELECT
      b.book_id AS id,
      b.title,
      b.price,
      b.stock_quantity,
      b.author_id,
      a.name AS author,
      b.genre_id,
      g.name AS genre,
      COALESCE(r.average_rating, 0)::float AS average_rating,
      COALESCE(r.total_ratings, 0)::int AS total_ratings,
      COALESCE(s.copies_sold, 0)::int AS copies_sold
    FROM book b
    JOIN author a ON a.author_id = b.author_id
    JOIN genre g ON g.genre_id = b.genre_id
    LEFT JOIN (
      SELECT book_id, AVG(rating) AS average_rating, COUNT(*) AS total_ratings
      FROM review
      GROUP BY book_id
    ) r ON r.book_id = b.book_id
    LEFT JOIN (
      SELECT oi.book_id, SUM(oi.quantity) AS copies_sold
      FROM order_item oi
      JOIN customer_order co ON co.order_id = oi.order_id
      WHERE co.status <> 'cancelled'
      GROUP BY oi.book_id
    ) s ON s.book_id = b.book_id
    WHERE b.is_active = TRUE
    ORDER BY b.book_id ASC
  `);

  return result.rows.map((book) => ({
    ...book,
    id: Number(book.id),
    author_id: Number(book.author_id),
    genre_id: Number(book.genre_id),
    price: Number(book.price),
  }));
}

// ==========================================
// 2. ONE CUSTOMER'S TASTE SIGNALS
// Ratings, purchases and bookshelf entries, each with a date
// so older signals can count for less.
// ==========================================

export async function getCustomerSignals(accountId) {
  const result = await pool.query(
    `
    SELECT 'rating' AS kind, book_id, rating::text AS detail, updated_at AS happened_at
    FROM review
    WHERE account_id = $1

    UNION ALL

    SELECT 'purchase' AS kind, oi.book_id, NULL AS detail, co.placed_at AS happened_at
    FROM order_item oi
    JOIN customer_order co ON co.order_id = oi.order_id
    WHERE co.account_id = $1
      AND co.status <> 'cancelled'

    UNION ALL

    SELECT 'shelf' AS kind, book_id, shelf AS detail, updated_at AS happened_at
    FROM reading_tracker
    WHERE account_id = $1
    `,
    [accountId]
  );

  return result.rows.map((row) => ({
    kind: row.kind,
    bookId: Number(row.book_id),
    detail: row.detail,
    happenedAt: row.happened_at ? new Date(row.happened_at) : null,
  }));
}

// ==========================================
// 3. POSITIVE INTERACTIONS FOR ALL CUSTOMERS
// Used only to count "readers who liked X also liked Y".
// Low ratings are left out so a disliked book is not a link.
// ==========================================

export async function getAllPositiveInteractions() {
  const result = await pool.query(`
    SELECT account_id, book_id FROM reading_tracker

    UNION

    SELECT co.account_id, oi.book_id
    FROM order_item oi
    JOIN customer_order co ON co.order_id = oi.order_id
    WHERE co.account_id IS NOT NULL
      AND co.status <> 'cancelled'

    UNION

    SELECT account_id, book_id FROM review WHERE rating >= 4
  `);

  return result.rows.map((row) => ({
    accountId: Number(row.account_id),
    bookId: Number(row.book_id),
  }));
}
