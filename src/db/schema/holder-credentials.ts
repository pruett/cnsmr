import { pgTable, uuid, timestamp, primaryKey } from "drizzle-orm/pg-core";
import { holders } from "./holders";
import { verifiableCredentials } from "./verifiable-credential";

/**
 * Holder Credentials Junction Table
 *
 * Establishes the many-to-many relationship between holders and verifiable credentials.
 * This table tracks which credentials are possessed by which holders, supporting the
 * W3C VC 2.1 model where holders can possess multiple credentials from various issuers.
 *
 * Key features:
 * - Many-to-many relationship mapping
 * - Acquisition timestamp tracking
 * - Composite primary key for efficient lookups
 * - Support for credential collection management
 *
 * Use cases:
 * - Digital wallet credential storage
 * - Credential collection queries
 * - Holder-specific credential filtering
 * - Audit trails for credential acquisition
 *
 * Business logic considerations:
 * - A holder can possess multiple credentials
 * - A credential can be held by multiple holders (shared credentials)
 * - Acquisition timestamp enables chronological ordering
 * - Supports bulk credential operations
 *
 * Relationships:
 * - Many-to-one with holders
 * - Many-to-one with verifiable_credentials
 */
export const holderCredentials = pgTable(
  "holder_credentials",
  {
    // Reference to the holder possessing the credential
    holderId: uuid("holder_id")
      .notNull()
      .references(() => holders.id),

    // Reference to the possessed credential
    credentialId: uuid("credential_id")
      .notNull()
      .references(() => verifiableCredentials.id),

    // Timestamp when the holder acquired this credential
    acquiredAt: timestamp("acquired_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    // Composite primary key to ensure unique holder-credential pairs
    pk: primaryKey({ columns: [table.holderId, table.credentialId] }),
  }),
);

export const idxHolderCredentialsHolder = index(
  "idx_holder_credentials_holder",
).on(holderCredentials.holderId);

export const idxHolderCredentialsActive = index("idx_holder_credentials_active")
  .on(holderCredentials.holderId, holderCredentials.acquiredAt)
  .desc(holderCredentials.acquiredAt);

export type HolderCredential = typeof holderCredentials.$inferSelect;
export type NewHolderCredential = typeof holderCredentials.$inferInsert;
