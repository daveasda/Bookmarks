import pool from "../config/db.js";

const bookColumns = `
  b.book_id AS id,
  b.title,
  a.name AS author,
  g.name AS genre,
  b.price,
  b.stock_quantity
`;

const toBook = (row) => ({
  ...row,
  id: Number(row.id),
  price: Number(row.price),
});

// ==========================================
// 1. SEARCH THE CATALOG
// ==========================================

export async function searchCatalog({
  text = null,
  genre = null,
  author = null,
  maxPrice = null,
  inStockOnly = false,
  limit = 8,
}) {
  const result = await pool.query(
    `
    SELECT ${bookColumns}
    FROM book b
    JOIN author a ON a.author_id = b.author_id
    JOIN genre g ON g.genre_id = b.genre_id
    WHERE b.is_active = TRUE
      AND ($1::text IS NULL OR b.title ILIKE '%' || $1 || '%' OR a.name ILIKE '%' || $1 || '%')
      AND ($2::text IS NULL OR LOWER(g.name) = LOWER($2))
      AND ($3::text IS NULL OR a.name ILIKE '%' || $3 || '%')
      AND ($4::numeric IS NULL OR b.price <= $4)
      AND ($5::boolean = FALSE OR b.stock_quantity > 0)
    ORDER BY
      (b.stock_quantity > 0) DESC,
      b.title ASC
    LIMIT $6
    `,
    [text, genre, author, maxPrice, inStockOnly, limit]
  );

  return result.rows.map(toBook);
}

// ==========================================
// 2. ONE BOOK WITH ITS RATING SUMMARY
// ==========================================

export async function findCatalogBook(bookId) {
  const result = await pool.query(
    `
    SELECT
      ${bookColumns},
      b.isbn,
      b.description,
      ROUND(AVG(r.rating)::numeric, 2) AS average_rating,
      COUNT(r.review_id)::int AS total_ratings
    FROM book b
    JOIN author a ON a.author_id = b.author_id
    JOIN genre g ON g.genre_id = b.genre_id
    LEFT JOIN review r ON r.book_id = b.book_id
    WHERE b.book_id = $1
      AND b.is_active = TRUE
    GROUP BY b.book_id, a.name, g.name
    `,
    [bookId]
  );

  const row = result.rows[0];

  if (!row) return null;

  return {
    ...toBook(row),
    average_rating: row.average_rating === null ? null : Number(row.average_rating),
  };
}

// ==========================================
// 3. MATCH TITLES THE CUSTOMER MENTIONED
// ==========================================

export async function findBookIdsByTitles(titles) {
  const ids = [];

  for (const title of titles) {
    const result = await pool.query(
      `
      SELECT book_id
      FROM book
      WHERE is_active = TRUE
        AND title ILIKE '%' || $1 || '%'
      ORDER BY (LOWER(TRIM(title)) = LOWER(TRIM($1))) DESC, LENGTH(title) ASC
      LIMIT 1
      `,
      [title]
    );

    if (result.rows[0]) ids.push(Number(result.rows[0].book_id));
  }

  return [...new Set(ids)];
}

// ==========================================
// 4. GENRE NAMES (for the chatbot's tool definitions)
// ==========================================

export async function listGenreNames() {
  const result = await pool.query(
    `SELECT name FROM genre ORDER BY name ASC`
  );

  return result.rows.map((row) => row.name);
}

// ==========================================
// 5. THE LOGGED-IN CUSTOMER'S ORDERS
// No address or phone number: only what the chatbot needs.
// ==========================================

export async function findChatOrders(accountId, limit = 5) {
  const result = await pool.query(
    `
    SELECT
      co.order_id,
      co.placed_at,
      co.status,
      co.delivery_method,
      co.total,
      COALESCE(
        JSON_AGG(
          JSON_BUILD_OBJECT(
            'book_id', oi.book_id,
            'title', oi.book_title,
            'quantity', oi.quantity
          )
          ORDER BY oi.order_item_id
        ) FILTER (WHERE oi.order_item_id IS NOT NULL),
        '[]'
      ) AS items
    FROM customer_order co
    LEFT JOIN order_item oi ON oi.order_id = co.order_id
    WHERE co.account_id = $1
    GROUP BY co.order_id
    ORDER BY co.placed_at DESC, co.order_id DESC
    LIMIT $2
    `,
    [accountId, limit]
  );

  return result.rows.map((row) => ({
    ...row,
    order_id: Number(row.order_id),
    total: Number(row.total),
  }));
}
