import {
  pgTable,
  uuid,
  text,
  jsonb,
  timestamp,
  boolean,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Credential Schemas Table
 *
 * Defines the structure and validation rules for verifiable credentials.
 * Supports JSON Schema and other schema formats for credential validation.
 *
 * Key features:
 * - Schema versioning support
 * - JSON Schema storage for credential structure definition
 * - Schema lifecycle management (active/inactive)
 * - URL-based schema identification
 *
 * This table supports the W3C VC 2.1 credentialSchema property, enabling
 * structured validation of credential claims and ensuring consistency
 * across credential types.
 *
 * Relationships:
 * - One-to-many with verifiable_credentials
 */
export const credentialSchemas = pgTable("credential_schemas", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),

  // URL identifier for the schema (used in credentialSchema.id)
  schemaUrl: text("schema_url").notNull().unique(),

  // Human-readable schema name
  schemaName: text("schema_name").notNull(),

  // Schema version for evolution tracking
  schemaVersion: text("schema_version").default("1.0"),

  // JSON Schema definition for credential validation
  // Stored as JSONB for efficient querying and validation
  schemaDefinition: jsonb("schema_definition").notNull(),

  // Creation timestamp
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),

  // Schema lifecycle management
  isActive: boolean("is_active").default(true),
});

export type CredentialSchema = typeof credentialSchemas.$inferSelect;
export type NewCredentialSchema = typeof credentialSchemas.$inferInsert;
