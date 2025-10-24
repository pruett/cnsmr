import { sql } from "drizzle-orm";
import {
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { credentialSchemas } from "./credential-schemas";
import { issuers } from "./issuers";
import { subjects } from "./subjects";

/**
 * Verifiable Credentials Table
 *
 * Central table implementing the W3C Verifiable Credentials Data Model 2.1 specification.
 * A verifiable credential is a tamper-evident credential that has authorship that can be
 * cryptographically verified.
 *
 * W3C VC 2.1 Required Fields (Section 4.1):
 * - @context: JSON-LD context array
 * - type: Array including "VerifiableCredential"
 * - issuer: Reference to issuing entity
 * - credentialSubject: Object containing claims about the subject
 *
 * W3C VC 2.1 Optional Fields (Sections 4.2-4.12):
 * - id: Unique identifier for the credential
 * - validFrom/validUntil: Validity period
 * - credentialSchema: Reference to schema for validation
 * - proof: Cryptographic proof (handled in separate proofs table)
 * - credentialStatus: Status information (handled via status tables)
 *
 * Key features:
 * - Full W3C VC 2.1 compliance
 * - JSON-LD context and type support
 * - Flexible credentialSubject storage
 * - Validity period management
 * - Complete credential storage as raw JSON
 * - Referential integrity with issuers, subjects, and schemas
 *
 * Relationships:
 * - Many-to-one with issuers (required)
 * - Many-to-one with subjects (optional, for explicit subject tracking)
 * - Many-to-one with credential_schemas (optional)
 * - One-to-many with credential_status_entries
 * - One-to-many with proofs
 * - Many-to-many with holders (via holder_credentials)
 * - Many-to-many with verifiable_presentations (via presentation_credentials)
 */
export const verifiableCredentials = pgTable(
  "verifiable_credentials",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),

    // W3C VC 2.1 Optional ID field - unique identifier for the credential
    // credentialId: text("credential_id").unique(),

    // W3C VC 2.1 REQUIRED: @context array
    // Must contain at least the base VC context
    // context: jsonb("context").notNull(),

    // W3C VC 2.1 REQUIRED: type array
    // Must include "VerifiableCredential"
    // type: jsonb("type").notNull(),

    // W3C VC 2.1 REQUIRED: issuer reference
    issuerId: uuid("issuer_id")
      .notNull()
      .references(() => issuers.id),

    // Optional subject reference for explicit subject tracking
    // In many cases, subject information is embedded in credentialSubject
    subjectId: uuid("subject_id").references(() => subjects.id),

    // W3C VC 2.1 REQUIRED: credentialSubject object containing claims
    // credentialSubject: jsonb("credential_subject").notNull(),

    // Optional schema reference for credential validation
    schemaId: uuid("schema_id").references(() => credentialSchemas.id),

    // W3C VC 2.1 Optional validity period
    validFrom: timestamp("valid_from", { withTimezone: true }),
    validUntil: timestamp("valid_until", { withTimezone: true }),

    // Human-readable credential information
    // name: text("name"),
    // description: text("description"),

    // Lifecycle timestamps
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),

    // Complete credential as JSON for full W3C VC 2.1 compliance
    // This preserves the exact structure and all fields as issued
    rawCredential: jsonb("raw_credential").notNull(),
  },
  (table) => [
    // Issuer-based credential queries with chronological ordering
    index("idx_credentials_issuer_created").on(
      table.issuerId,
      table.createdAt.desc(),
    ),
    // Subject-based credential queries
    index("idx_credentials_subject").on(table.subjectId),
    // Validity period range queries for credential verification
    index("idx_credentials_validity").on(table.validFrom, table.validUntil),
    // Created timestamp for chronological queries
    index("idx_credentials_created").on(table.createdAt.desc()),

    check(
      "valid_dates",
      sql`${table.validUntil} IS NULL OR ${table.validFrom} IS NULL OR ${table.validUntil} > ${table.validFrom}`,
    ),
  ],
);

export type VerifiableCredential = typeof verifiableCredentials.$inferSelect;
export type NewVerifiableCredential = typeof verifiableCredentials.$inferInsert;
