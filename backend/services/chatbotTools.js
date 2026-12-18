import {
  searchCatalog,
  findCatalogBook,
  findBookIdsByTitles,
  findChatOrders,
} from "../models/chatbotModel.js";
import { recommendBooks, stockStatus } from "./recommendationService.js";

// ==========================================
// TOOL DEFINITIONS
// Every tool is read-only. The account a tool acts for always comes
// from the login cookie (context.accountId), never from the model.
// ==========================================

export function buildToolDefinitions(genreNames) {
  const genre = {
    type: "string",
    enum: genreNames,
  };

  return [
    {
      name: "search_books",
      description:
        "Search the BookMarks catalog. Use it for any question about a book's price, availability or whether we sell it. Returns up to 8 books with price in LKR and stock status.",
      input_schema: {
        type: "object",
        properties: {
          text: { type: "string", description: "Words from the title or author name." },
          genre: { ...genre, description: "Limit to one genre." },
          author: { type: "string", description: "Author name or part of it." },
          max_price: { type: "number", description: "Highest price in LKR." },
          in_stock_only: { type: "boolean", description: "Only books that can be ordered now." },
        },
        additionalProperties: false,
      },
    },
    {
      name: "get_book_details",
      description:
        "Get one book's full details: price, stock status, description, ISBN and average rating. Use the id from search_books or recommend_books.",
      input_schema: {
        type: "object",
        properties: {
          book_id: { type: "integer", description: "The book's id." },
        },
        required: ["book_id"],
        additionalProperties: false,
      },
    },
    {
      name: "recommend_books",
      description:
        "Get personalised book suggestions ranked by the store's recommender, which uses the logged-in customer's ratings, purchases and bookshelves (or popularity for guests). Translate the customer's mood and wishes into these inputs. Only ever recommend books this tool returns.",
      input_schema: {
        type: "object",
        properties: {
          mood_genres: {
            type: "array",
            items: genre,
            description: "Genres that fit the mood or wish the customer described. These are boosted, not required.",
          },
          only_genres: {
            type: "array",
            items: genre,
            description: "Use only when the customer explicitly limits the genre (e.g. 'only romance').",
          },
          exclude_genres: {
            type: "array",
            items: genre,
            description: "Genres the customer does not want.",
          },
          max_price: { type: "number", description: "Highest price in LKR, if the customer gave a budget." },
          liked_titles: {
            type: "array",
            items: { type: "string" },
            description: "Titles the customer said they loved, to steer the suggestions.",
          },
          count: { type: "integer", description: "How many suggestions to return (1-8). Default 5." },
        },
        additionalProperties: false,
      },
    },
    {
      name: "get_my_orders",
      description:
        "Get the logged-in customer's 5 most recent orders with status, delivery method, date placed and total. Returns a message asking them to log in if they are a guest.",
      input_schema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
    },
  ];
}

// ==========================================
// INPUT VALIDATION
// ==========================================

export class ToolInputError extends Error {}

function optionalString(value, field, max = 100) {
  if (value == null || value === "") return null;

  if (typeof value !== "string" || value.trim().length > max) {
    throw new ToolInputError(`${field} must be text of at most ${max} characters.`);
  }

  return value.trim();
}

function optionalPrice(value, field) {
  if (value == null) return null;

  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new ToolInputError(`${field} must be a positive number.`);
  }

  return value;
}

function genreList(value, field, genreNames) {
  if (value == null) return [];

  if (!Array.isArray(value) || value.length > 15) {
    throw new ToolInputError(`${field} must be a list of genres.`);
  }

  const known = new Set(genreNames.map((name) => name.toLowerCase()));

  for (const item of value) {
    if (typeof item !== "string" || !known.has(item.toLowerCase())) {
      throw new ToolInputError(`${field} contains an unknown genre: ${item}`);
    }
  }

  return value;
}

function validId(value) {
  return Number.isSafeInteger(value) && value > 0;
}

// ==========================================
// TOOL EXECUTION
// Returns a JSON string for the tool_result. Throws ToolInputError
// for bad input, which the caller reports back to the model.
// ==========================================

const defaultData = {
  searchCatalog,
  findCatalogBook,
  findBookIdsByTitles,
  findChatOrders,
  recommendBooks,
};

export async function executeTool(name, input, context, data = defaultData) {
  const { accountId = null, role = null, genreNames = [] } = context;
  const args = input && typeof input === "object" ? input : {};

  switch (name) {
    case "search_books": {
      const genre = optionalString(args.genre, "genre");

      if (genre) genreList([genre], "genre", genreNames);

      if (args.in_stock_only != null && typeof args.in_stock_only !== "boolean") {
        throw new ToolInputError("in_stock_only must be true or false.");
      }

      const books = await data.searchCatalog({
        text: optionalString(args.text, "text"),
        genre,
        author: optionalString(args.author, "author"),
        maxPrice: optionalPrice(args.max_price, "max_price"),
        inStockOnly: args.in_stock_only === true,
        limit: 8,
      });

      return JSON.stringify({
        results: books.map((book) => ({
          id: book.id,
          title: book.title,
          author: book.author,
          genre: book.genre,
          price_lkr: book.price,
          stock_status: stockStatus(book.stock_quantity),
          link: `/book/${book.id}`,
        })),
      });
    }

    case "get_book_details": {
      if (!validId(args.book_id)) {
        throw new ToolInputError("book_id must be a positive whole number.");
      }

      const book = await data.findCatalogBook(args.book_id);

      if (!book) return JSON.stringify({ error: "No book with that id is for sale." });

      return JSON.stringify({
        id: book.id,
        title: book.title,
        author: book.author,
        genre: book.genre,
        isbn: book.isbn,
        price_lkr: book.price,
        stock_status: stockStatus(book.stock_quantity),
        description: book.description,
        average_rating: book.average_rating,
        total_ratings: book.total_ratings,
        link: `/book/${book.id}`,
      });
    }

    case "recommend_books": {
      const count = args.count == null ? 5 : args.count;

      if (!Number.isSafeInteger(count) || count < 1 || count > 8) {
        throw new ToolInputError("count must be a whole number from 1 to 8.");
      }

      let likedTitles = [];

      if (args.liked_titles != null) {
        if (!Array.isArray(args.liked_titles) || args.liked_titles.length > 5) {
          throw new ToolInputError("liked_titles must be a list of at most 5 titles.");
        }

        likedTitles = args.liked_titles.map((title) => optionalString(title, "liked_titles"))
          .filter(Boolean);
      }

      const seedBookIds = likedTitles.length
        ? await data.findBookIdsByTitles(likedTitles)
        : [];

      // Bookshelves and ratings belong to customers; an admin gets
      // popularity-based suggestions like a guest.
      const personalAccount = role === "customer" ? accountId : null;

      const result = await data.recommendBooks({
        accountId: personalAccount,
        seedBookIds,
        moodGenres: genreList(args.mood_genres, "mood_genres", genreNames),
        onlyGenres: genreList(args.only_genres, "only_genres", genreNames),
        excludeGenres: genreList(args.exclude_genres, "exclude_genres", genreNames),
        maxPrice: optionalPrice(args.max_price, "max_price"),
        count,
      });

      return JSON.stringify({
        personalized: result.personalized,
        note: result.personalized
          ? "Ranked using this customer's own reading history."
          : "This customer has no reading history yet, so these are ranked by popularity and mood.",
        books: result.books.map((book) => ({
          id: book.id,
          title: book.title,
          author: book.author,
          genre: book.genre,
          price_lkr: book.price,
          stock_status: book.stock_status,
          average_rating: book.average_rating,
          reason: book.reason,
          link: book.link,
        })),
      });
    }

    case "get_my_orders": {
      if (!accountId) {
        return JSON.stringify({
          error: "The customer is not logged in. Ask them to log in to see their orders.",
        });
      }

      const orders = await data.findChatOrders(accountId, 5);

      return JSON.stringify({
        orders: orders.map((order) => ({
          order_id: order.order_id,
          placed_at: order.placed_at,
          status: order.status,
          delivery_method: order.delivery_method,
          total_lkr: order.total,
          books: order.items.map((item) => ({
            title: item.title,
            quantity: item.quantity,
            link: `/book/${item.book_id}`,
          })),
        })),
      });
    }

    default:
      throw new ToolInputError(`Unknown tool: ${name}`);
  }
}
