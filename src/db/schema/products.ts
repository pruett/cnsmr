import {
  pgTable,
  uuid,
  text,
  bigint,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { merchants } from "./merchants";
import { subjects } from "./subjects";

/**
 * Products Table
 *
 * Represents products or services that can act as SUBJECTS in verifiable credentials
 * within the W3C VC 2.1 model. Products are tangible or intangible items that merchants
 * offer, and about which claims can be made through verifiable credentials.
 *
 * Key features:
 * - Merchant ownership and management
 * - Monetary value storage using industry best practices (cents)
 * - Flexible description and metadata support
 * - Standard lifecycle timestamps
 * - Acts as a subject in the verifiable credentials model
 *
 * Monetary Storage Best Practices:
 * - Price stored as bigint in cents to avoid floating-point precision issues
 * - Example: $19.99 stored as 1999 cents
 * - Supports international currencies when combined with currency metadata
 * - Ensures accurate financial calculations
 *
 * Verifiable Credentials Integration:
 * - Products are SUBJECTS in the W3C VC model
 * - Each product has a one-to-one relationship with a subject entry
 * - Credentials can make claims about products (authenticity, origin, quality, etc.)
 * - The subjectId foreign key establishes referential integrity
 * - Claims about products are stored in the credentialSubject field of credentials
 *
 * Use cases:
 * - Product authenticity verification credentials
 * - Supply chain provenance credentials
 * - Product certification credentials (organic, fair trade, etc.)
 * - Quality assurance credentials
 * - Merchant inventory management
 *
 * Business logic considerations:
 * - Each product belongs to exactly one merchant
 * - Products are subjects about which claims can be made
 * - Price changes should be tracked through updated_at timestamp
 * - Product descriptions support rich text or structured data
 * - To create credentials about a product, reference it as a subject
 *
 * Relationships:
 * - Many-to-one with merchants (required)
 * - One-to-one with subjects (required) - establishes product as a VC subject
 * - One-to-many with verifiable_credentials (via subject relationship)
 */
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),

    // Reference to the owning merchant
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id),

    // Reference to the subject entry for this product
    // Products are subjects in the W3C VC model
    subjectId: uuid("subject_id")
      .notNull()
      .unique()
      .references(() => subjects.id, { onDelete: "cascade" }),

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
    // Subject relationship index for VC model queries
    index("idx_products_subject").on(table.subjectId),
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
