import { pgTable, uuid, text, timestamp, jsonb } from "drizzle-orm/pg-core";

/**
 * Merchants Table
 *
 * Represents merchant entities that can be associated with verifiable credentials.
 * Merchants are businesses or organizations that may issue, request, or be referenced
 * in verifiable credentials within the system.
 *
 * Key features:
 * - Basic merchant identification and metadata
 * - Flexible metadata storage for merchant-specific information
 * - Standard lifecycle timestamps
 * - Support for merchant descriptions and additional data
 *
 * Relationships:
 * - One-to-many with verifiable_credentials (credentials can be associated with merchants)
 */
export const merchants = pgTable("merchants", {
  id: uuid("id").primaryKey().defaultRandom(),

  // Human-readable merchant information
  name: text("name").notNull(),
  description: text("description"),

  // Additional metadata for merchant-specific information
  metadata: jsonb("metadata").default("{}"),

  // Lifecycle timestamps
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export type Merchant = typeof merchants.$inferSelect;
export type NewMerchant = typeof merchants.$inferInsert;