import {
  pgTable,
  uuid,
  text,
  bigint,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { merchants } from "./merchants";

/**
 * Products Table
 *
 * Represents products or services that can be associated with verifiable credentials
 * within the system. Products serve as tangible or intangible items that merchants
 * offer and that can be linked to credential verification workflows.
 *
 * Key features:
 * - Merchant ownership and management
 * - Monetary value storage using industry best practices (cents)
 * - Flexible description and metadata support
 * - Standard lifecycle timestamps
 * - Many-to-many relationship support with verifiable credentials
 *
 * Monetary Storage Best Practices:
 * - Price stored as bigint in cents to avoid floating-point precision issues
 * - Example: $19.99 stored as 1999 cents
 * - Supports international currencies when combined with currency metadata
 * - Ensures accurate financial calculations
 *
 * Use cases:
 * - E-commerce product verification
 * - Service credential validation
 * - Product authenticity tracking
 * - Merchant inventory management
 * - Credential-gated product access
 *
 * Business logic considerations:
 * - Each product belongs to exactly one merchant
 * - Products can be associated with multiple credentials
 * - Price changes should be tracked through updated_at timestamp
 * - Product descriptions support rich text or structured data
 *
 * Relationships:
 * - Many-to-one with merchants (required)
 * - Many-to-many with verifiable_credentials (via product_credentials junction table)
 */
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    // Reference to the owning merchant
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id),

    // Product identification and description
    name: text("name").notNull(),
    description: text("description"),

    // Monetary value stored as cents (bigint) to avoid floating-point issues
    // Example: $19.99 stored as 1999
    priceInCents: bigint("price_in_cents", { mode: "number" }).notNull(),

    // Lifecycle timestamps
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    // Merchant-based product queries with chronological ordering
    index("idx_products_merchant_created").on(
      table.merchantId,
      table.createdAt.desc(),
    ),
    // Price-based range queries for filtering and sorting
    index("idx_products_price").on(table.priceInCents),
    // Name-based text search support
    index("idx_products_name").on(table.name),
    // Created timestamp for chronological queries
    index("idx_products_created").on(table.createdAt.desc()),
  ],
);

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;