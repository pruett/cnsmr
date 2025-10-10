import { pgTable, uuid, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { issuers } from "./issuers";

/**
 * Merchants Table
 *
 * Represents merchant entities that can act as issuers of verifiable credentials.
 * Merchants are businesses or organizations that have the authority to issue credentials
 * through their associated issuer identity (DID).
 *
 * Key features:
 * - Basic merchant identification and metadata
 * - Flexible metadata storage for merchant-specific information
 * - Standard lifecycle timestamps
 * - Support for merchant descriptions and additional data
 * - Association with an issuer identity for credential issuance
 *
 * Relationships:
 * - Many-to-one with issuers (a merchant acts through an issuer identity)
 */
export const merchants = pgTable("merchants", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),

  // Reference to the issuer identity this merchant uses
  // This links the merchant to their DID and cryptographic keys for credential issuance
  issuerId: uuid("issuer_id")
    .notNull()
    .unique()
    .references(() => issuers.id),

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
