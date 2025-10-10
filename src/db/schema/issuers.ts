import {
  pgTable,
  uuid,
  text,
  jsonb,
  timestamp,
  check,
  pgEnum,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const statusEnum = pgEnum("status", ["active", "suspended", "revoked"]);

/**
 * Issuers Table
 *
 * Represents entities that can issue verifiable credentials according to W3C VC 2.1 specification.
 * An issuer is "a role an entity can perform by asserting claims about one or more subjects".
 *
 * Key features:
 * - DID-based identity management
 * - Cryptographic key storage for signature verification
 * - Status tracking for issuer lifecycle management
 * - Metadata storage for additional issuer information
 *
 * Relationships:
 * - One-to-many with verifiable_credentials
 * - One-to-many with credential_status_lists
 */
export const issuers = pgTable("issuers", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),

  // W3C VC 2.1 issuer identifier (typically a DID)
  did: text("did").notNull().unique(),

  // Human-readable issuer information
  name: text("name"),
  description: text("description"),

  // Cryptographic keys for credential signing and verification
  // Stored as JSONB to support multiple key formats and cryptographic suites
  publicKeys: jsonb("public_keys").notNull(),

  // Encrypted private keys for credential signing
  // SECURITY: Must be encrypted using AES-256-GCM, stored in HSM/Key Vault in production
  encryptedPrivateKeys: jsonb("encrypted_private_keys"),

  // Additional metadata for issuer-specific information
  metadata: jsonb("metadata").default("{}"),

  // Lifecycle timestamps
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),

  // Issuer status for lifecycle management
  status: statusEnum("status").default("active"),
});

export type Issuer = typeof issuers.$inferSelect;
export type NewIssuer = typeof issuers.$inferInsert;
