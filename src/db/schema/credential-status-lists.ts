import {
  pgTable,
  uuid,
  text,
  bytea,
  integer,
  timestamp,
  check,
  index,
} from "drizzle-orm/pg-core";
import { issuers } from "./issuers";

/**
 * Credential Status Lists Table
 *
 * Implements the BitstringStatusList mechanism for privacy-preserving credential status checking
 * according to W3C VC Status List 2021 specification and W3C VC 2.1 requirements.
 *
 * BitstringStatusList provides:
 * - Privacy-preserving status checking (verifiers can't correlate status checks)
 * - Efficient bulk status updates
 * - Compression for reduced storage and bandwidth
 * - Support for multiple status purposes (revocation, suspension)
 *
 * W3C Specification Requirements:
 * - Minimum size: 131,072 bits (16KB uncompressed)
 * - GZIP compression with multibase base64url encoding
 * - Left-most bit indexing (index 0 = leftmost bit)
 * - Random index assignment for privacy protection
 * - Support for revocation and suspension purposes
 *
 * Technical Implementation:
 * - Compressed bitstring stored as BYTEA (GZIP compressed)
 * - Atomic updates ensure consistency
 * - One status list per purpose per issuer (recommended pattern)
 *
 * Relationships:
 * - Many-to-one with issuers
 * - One-to-many with credential_status_entries
 */
export const credentialStatusLists = pgTable(
  "credential_status_lists",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    // URL where this status list is published
    // Used in credentialStatus.statusListCredential field
    statusListUrl: text("status_list_url").notNull().unique(),

    // Purpose of this status list (revocation, suspension, etc.)
    statusPurpose: text("status_purpose").notNull(),

    // GZIP compressed bitstring
    // Stored as binary data for efficient storage and transfer
    bitstringCompressed: bytea("bitstring_compressed").notNull(),

    // Size of the bitstring in bits
    // Minimum 131,072 bits per W3C specification
    bitstringSize: integer("bitstring_size").notNull().default(131072),

    // Issuer who manages this status list
    issuerId: uuid("issuer_id")
      .notNull()
      .references(() => issuers.id),

    // Lifecycle timestamps
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    // Ensure status purpose is valid
    validPurpose: check(
      "valid_purpose",
      `${table.statusPurpose} IN ('revocation', 'suspension', 'refresh', 'message')`,
    ),
    // Enforce minimum bitstring size per W3C specification
    minBitstringSize: check(
      "min_bitstring_size",
      `${table.bitstringSize} >= 131072`,
    ),
  }),
);

export const idxStatusListsPurpose = index("idx_status_lists_purpose").on(
  credentialStatusLists.statusPurpose,
);

export type CredentialStatusList = typeof credentialStatusLists.$inferSelect;
export type NewCredentialStatusList = typeof credentialStatusLists.$inferInsert;
