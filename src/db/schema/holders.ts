import { sql } from "drizzle-orm";
import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./better-auth";

/**
 * Holders Table
 *
 * Represents entities that can possess and present verifiable credentials according to W3C VC 2.1.
 * A holder is "a role an entity might perform by possessing one or more verifiable credentials".
 *
 * In this system, holders represent "wallets" that users can create to organize their credentials.
 * Users can have multiple wallets for different contexts (personal, work, privacy-separated identities, etc.)
 *
 * Key features:
 * - DID-based identity management
 * - Multiple wallets per user support (1:M user → holders relationship)
 * - Support for credential collection management
 * - Metadata storage for holder-specific information
 * - Relationship tracking with owned credentials
 *
 * Relationships:
 * - Many-to-one with user (multiple wallets per user)
 * - Many-to-many with verifiable_credentials (via holder_credentials junction table)
 * - One-to-many with verifiable_presentations
 */
export const holders = pgTable("holders", {
  id: uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),

  // Reference to the authenticated user who owns this wallet/holder
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),

  // W3C VC holder identifier (typically a DID)
  didIdentifier: text("did_identifier").notNull().unique(),

  // Human-readable holder/wallet name (e.g., "Personal", "Work", "Travel")
  name: text("name"),

  // Lifecycle timestamps
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),

  // Additional metadata for holder-specific information
  metadata: jsonb("metadata").default("{}"),
});

export type Holder = typeof holders.$inferSelect;
export type NewHolder = typeof holders.$inferInsert;
