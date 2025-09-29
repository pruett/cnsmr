import { pgTable, uuid, primaryKey } from "drizzle-orm/pg-core";
import { verifiablePresentations } from "./verifiable-presentations";
import { verifiableCredentials } from "./verifiable-credentials";

/**
 * Presentation Credentials Junction Table
 *
 * Establishes the many-to-many relationship between verifiable presentations and
 * verifiable credentials. This table tracks which credentials are included in
 * each presentation, supporting the W3C VC 2.1 model where presentations can
 * bundle multiple credentials.
 *
 * Key features:
 * - Many-to-many relationship mapping
 * - Composite primary key for efficient lookups
 * - Support for selective credential disclosure
 * - Enables complex presentation scenarios
 *
 * W3C VC 2.1 Presentation Model:
 * - Presentations contain one or more verifiable credentials
 * - Credentials can be included in multiple presentations
 * - Enables selective disclosure of credential subsets
 * - Supports zero-knowledge proof scenarios
 *
 * Use cases:
 * - Age verification (present only age credential)
 * - Employment verification (present education + work credentials)
 * - Identity bundling (present multiple identity aspects)
 * - Compliance presentations (present required credential set)
 *
 * Business logic considerations:
 * - A presentation must contain at least one credential
 * - A credential can be presented multiple times
 * - Presentations are typically short-lived
 * - Supports batch verification scenarios
 *
 * Relationships:
 * - Many-to-one with verifiable_presentations
 * - Many-to-one with verifiable_credentials
 */
export const presentationCredentials = pgTable(
  "presentation_credentials",
  {
    // Reference to the presentation containing the credential
    presentationId: uuid("presentation_id")
      .notNull()
      .references(() => verifiablePresentations.id),

    // Reference to the credential included in the presentation
    credentialId: uuid("credential_id")
      .notNull()
      .references(() => verifiableCredentials.id),
  },
  (table) => [
    // Composite primary key to ensure unique presentation-credential pairs
    primaryKey({ columns: [table.presentationId, table.credentialId] }),
  ],
);

export type PresentationCredential =
  typeof presentationCredentials.$inferSelect;
export type NewPresentationCredential =
  typeof presentationCredentials.$inferInsert;
