import {
  pgTable,
  uuid,
  text,
  jsonb,
  timestamp,
  check,
} from "drizzle-orm/pg-core";
import { holders } from "./holders";

/**
 * Verifiable Presentations Table
 *
 * Represents verifiable presentations according to W3C VC 2.1 specification.
 * A verifiable presentation is a tamper-evident presentation encoded in such a way that
 * authorship of the data can be trusted after a process of cryptographic verification.
 *
 * W3C VC 2.1 Presentation Requirements:
 * - type: Array including "VerifiablePresentation"
 * - holder: Optional holder identifier (typically a DID)
 * - verifiableCredential: Array of credentials (handled via junction table)
 * - proof: Cryptographic proof (handled via proofs table)
 *
 * Key features:
 * - Short-lived by design (presentations are typically session-based)
 * - Challenge-response support for security
 * - Domain binding for cross-origin protection
 * - Audit trail capabilities
 * - JSON-LD context support
 * - Complete presentation preservation
 *
 * Presentation Lifecycle:
 * - Created when holder wants to present credentials
 * - Expires quickly to prevent replay attacks
 * - May include challenge from verifier
 * - Contains cryptographic proof of holder's identity
 *
 * Relationships:
 * - Many-to-one with holders (optional)
 * - Many-to-many with verifiable_credentials (via presentation_credentials)
 * - One-to-many with proofs
 */
export const verifiablePresentations = pgTable(
  "verifiable_presentations",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    // Optional presentation identifier (typically a URL)
    presentationId: text("presentation_id").unique(),

    // W3C VC 2.1 REQUIRED: type array (must include "VerifiablePresentation")
    type: jsonb("type").notNull().default('["VerifiablePresentation"]'),

    // Optional holder reference (presentations may be anonymous)
    holderId: uuid("holder_id").references(() => holders.id),

    // Verifier identifier (not necessarily in database, could be external)
    verifierIdentifier: text("verifier_identifier"),

    // W3C VC 2.1 @context array for JSON-LD processing
    context: jsonb("context").default(
      '["https://www.w3.org/2018/credentials/v1"]',
    ),

    // Lifecycle timestamps
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),

    // Short-lived expiration for security
    expiresAt: timestamp("expires_at", { withTimezone: true }),

    // Challenge from verifier to prevent replay attacks
    challenge: text("challenge"),

    // Domain for cross-origin protection
    domain: text("domain"),

    // Complete presentation as JSON for full W3C VC 2.1 compliance
    rawPresentation: jsonb("raw_presentation").notNull(),
  },
  (table) => ({
    // Ensure presentations are short-lived when expiration is set
    validPresentationLifetime: check(
      "valid_presentation_lifetime",
      `${table.expiresAt} IS NULL OR ${table.expiresAt} > ${table.createdAt}`,
    ),
  }),
);

export const idxPresentationsHolder = index("idx_presentations_holder").on(
  verifiablePresentations.holderId,
);

// Presentation expiration cleanup queries
export const idxPresentationsExpires = index("idx_presentations_expires").on(
  verifiablePresentations.expiresAt,
);

export type VerifiablePresentation =
  typeof verifiablePresentations.$inferSelect;
export type NewVerifiablePresentation =
  typeof verifiablePresentations.$inferInsert;
