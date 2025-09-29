import { pgTable, uuid, text, jsonb, timestamp } from "drizzle-orm/pg-core";

/**
 * Subjects Table
 *
 * Represents entities about which claims are made in verifiable credentials according to W3C VC 2.1.
 * A subject is "a thing about which claims are made".
 *
 * Key features:
 * - Flexible identifier system (can be DIDs, URLs, or other identifiers)
 * - Subject type classification (individual, organization, thing, etc.)
 * - Metadata storage for subject-specific information
 * - Support for subjects that differ from holders
 *
 * Note: In many cases, the subject and holder are the same entity. This table provides
 * flexibility for use cases where they differ (e.g., parent holding credential about child).
 *
 * Relationships:
 * - One-to-many with verifiable_credentials
 */
export const subjects = pgTable("subjects", {
  id: uuid("id").primaryKey().defaultRandom(),

  // Subject identifier (can be DID, URL, or other identifier)
  identifier: text("identifier").notNull().unique(),

  // Human-readable subject information
  name: text("name"),

  // Type of subject for classification purposes
  subjectType: text("subject_type").default("individual"),

  // Creation timestamp
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),

  // Additional metadata for subject-specific information
  metadata: jsonb("metadata").default("{}"),
});

export type Subject = typeof subjects.$inferSelect;
export type NewSubject = typeof subjects.$inferInsert;
