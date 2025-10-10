import { pgTable, uuid, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Subjects Table
 *
 * Represents entities about which claims are made in verifiable credentials according to W3C VC 2.1.
 * A subject is "a thing about which claims are made".
 *
 * Key features:
 * - Flexible identifier system (DIDs, HTTPS URLs, URNs per W3C VC Data Model 2.0)
 * - Controller Documents 1.0 specification support
 * - Subject type classification (individual, organization, product, thing, etc.)
 * - Metadata storage for subject-specific information
 * - Support for subjects that differ from holders
 * - Can represent any entity including people, organizations, and products
 *
 * Identifier Support (per W3C VC Data Model 2.0):
 * - DIDs: did:method:specific-id (e.g., did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK)
 * - HTTPS URLs: https://example.com/subjects/123
 * - URNs: urn:uuid:0c07c1ce-57cb-41af-bef2-1b932b986873
 *
 * Subject Types:
 * - individual: A person about whom claims are made
 * - organization: A business or institution about which claims are made
 * - product: A product or service about which claims are made (e.g., authenticity, origin)
 * - thing: Any other entity that can be the subject of claims
 *
 * Product Integration:
 * - Products from the products table can be represented as subjects
 * - Use the product's UUID as the identifier
 * - Set subjectType to "product"
 * - This enables credentials to make claims about products (authenticity, provenance, etc.)
 *
 * Note: In many cases, the subject and holder are the same entity. This table provides
 * flexibility for use cases where they differ (e.g., parent holding credential about child,
 * merchant holding credential about product).
 *
 * Relationships:
 * - One-to-many with verifiable_credentials
 */
export const subjects = pgTable("subjects", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),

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
