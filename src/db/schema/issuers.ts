import { pgTable, uuid, text, jsonb, timestamp, check } from 'drizzle-orm/pg-core';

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
export const issuers = pgTable(
  'issuers',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    // W3C VC 2.1 issuer identifier (typically a DID)
    didIdentifier: text('did_identifier').notNull().unique(),

    // Human-readable issuer information
    name: text('name'),
    description: text('description'),

    // Cryptographic keys for credential signing and verification
    // Stored as JSONB to support multiple key formats and cryptographic suites
    publicKeys: jsonb('public_keys').notNull(),

    // Additional metadata for issuer-specific information
    metadata: jsonb('metadata').default('{}'),

    // Lifecycle timestamps
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),

    // Issuer status for lifecycle management
    status: text('status').default('active'),
  },
  (table) => ({
    // Constraint to ensure status is one of the valid values
    validStatus: check('valid_status', `${table.status} IN ('active', 'suspended', 'revoked')`),
  })
);

export type Issuer = typeof issuers.$inferSelect;
export type NewIssuer = typeof issuers.$inferInsert;