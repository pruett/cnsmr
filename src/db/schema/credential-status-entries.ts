import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { credentialStatusLists } from "./credential-status-lists";
import { verifiableCredentials } from "./verifiable-credentials";

export const statusPurposeEnum = pgEnum("status_purpose", [
  "revocation",
  "suspension",
  "refresh",
  "message",
]);

/**
 * Credential Status Entries Table
 *
 * Individual status entries for verifiable credentials within BitstringStatusList structures.
 * Each entry represents a specific position in a status list bitstring and tracks the
 * current status of a credential.
 *
 * This table implements the mapping between verifiable credentials and their positions
 * in BitstringStatusList bitstrings, enabling privacy-preserving status checking.
 *
 * Key features:
 * - Maps credentials to specific bitstring positions
 * - Tracks current status (valid/revoked/suspended)
 * - Supports multiple status purposes per credential
 * - Ensures unique index assignment within status lists
 * - Enables atomic status updates with bitstring modifications
 *
 * Privacy considerations:
 * - Random index assignment prevents correlation attacks
 * - No individual credential tracking in status checking process
 * - Batch updates hide individual credential status changes
 *
 * W3C VC 2.1 Compliance:
 * - Implements credentialStatus property requirements
 * - Supports statusListIndex and statusListCredential fields
 * - Enables verifiable credential status checking per specification
 *
 * Relationships:
 * - Many-to-one with verifiable_credentials
 * - Many-to-one with credential_status_lists
 */
export const credentialStatusEntries = pgTable(
  "credential_status_entries",
  {
    id: uuid("id").primaryKey().default(sql`uuidv7()`),

    // Reference to the credential this status entry describes
    credentialId: uuid("credential_id")
      .notNull()
      .references(() => verifiableCredentials.id),

    // Reference to the status list containing this entry
    statusListId: uuid("status_list_id")
      .notNull()
      .references(() => credentialStatusLists.id),

    // Index position within the status list bitstring
    // Must be unique within each status list
    statusListIndex: integer("status_list_index").notNull(),

    // Purpose of this status entry (must match status list purpose)
    statusPurpose: statusPurposeEnum("status_purpose").notNull(),

    // Size of the status entry in bits (typically 1 bit)
    statusSize: integer("status_size").default(1),

    // Current status of the credential
    // false = valid/not revoked/not suspended
    // true = revoked/suspended (depending on purpose)
    currentStatus: boolean("current_status").default(false),

    // Lifecycle timestamps
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    // INDEXES
    index("idx_status_entries_credential").on(table.credentialId),
    index("idx_status_entries_list_index").on(
      table.statusListId,
      table.statusListIndex,
    ),
    // UNIQUE
    unique("unique_status_list_index").on(
      table.statusListId,
      table.statusListIndex,
    ),
  ],
);

export type CredentialStatusEntry = typeof credentialStatusEntries.$inferSelect;
export type NewCredentialStatusEntry =
  typeof credentialStatusEntries.$inferInsert;
