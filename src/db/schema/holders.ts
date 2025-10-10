import { pgTable, uuid, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Holders Table
 *
 * Represents entities that can possess and present verifiable credentials according to W3C VC 2.1.
 * A holder is "a role an entity might perform by possessing one or more verifiable credentials".
 *
 * Key features:
 * - DID-based identity management
 * - Support for credential collection management
 * - Metadata storage for holder-specific information
 * - Relationship tracking with owned credentials
 *
 * Relationships:
 * - Many-to-many with verifiable_credentials (via holder_credentials junction table)
 * - One-to-many with verifiable_presentations
 */
export const holders = pgTable("holders", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),

  // W3C VC holder identifier (typically a DID)
  didIdentifier: text("did_identifier").notNull().unique(),

  // Human-readable holder information
  name: text("name"),

  // Lifecycle timestamps
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),

  // Additional metadata for holder-specific information
  metadata: jsonb("metadata").default("{}"),
});

export type Holder = typeof holders.$inferSelect;
export type NewHolder = typeof holders.$inferInsert;
