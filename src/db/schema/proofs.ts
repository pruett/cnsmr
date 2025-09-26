import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  check,
} from "drizzle-orm/pg-core";
import { verifiableCredentials } from "./verifiable-credentials";
import { verifiablePresentations } from "./verifiable-presentations";

/**
 * Proofs Table
 *
 * Stores cryptographic proofs for verifiable credentials and presentations according to W3C VC 2.1.
 * Proofs provide cryptographic integrity and authenticity verification for credentials.
 *
 * W3C VC 2.1 Proof Requirements (Section 4.12):
 * - type: Proof mechanism type (e.g., "DataIntegrityProof")
 * - cryptosuite: Cryptographic suite used (e.g., "ecdsa-2019", "eddsa-2022")
 * - created: Timestamp when proof was created
 * - verificationMethod: Key or method used for verification
 * - proofPurpose: Purpose of the proof (e.g., "assertionMethod", "authentication")
 * - proofValue: The actual cryptographic proof value
 *
 * Key features:
 * - Support for multiple cryptographic suites
 * - Challenge-response proof support for presentations
 * - Domain-specific proofs for security
 * - Complete proof preservation as JSON
 * - Flexible proof purpose classification
 *
 * Note: Proofs can be attached to either credentials or presentations, but not both.
 * The proof_ownership constraint ensures this mutual exclusivity.
 *
 * Relationships:
 * - Many-to-one with verifiable_credentials (optional)
 * - Many-to-one with verifiable_presentations (optional, defined later)
 */
export const proofs = pgTable(
  "proofs",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    // Reference to credential (mutually exclusive with presentation)
    credentialId: uuid("credential_id").references(
      () => verifiableCredentials.id,
    ),

    // Reference to presentation (mutually exclusive with credential)
    presentationId: uuid("presentation_id").references(
      () => verifiablePresentations.id,
    ),

    // W3C VC 2.1 REQUIRED: Proof type
    proofType: text("proof_type").notNull(),

    // W3C VC 2.1 Cryptographic suite identifier
    cryptosuite: text("cryptosuite"),

    // W3C VC 2.1 Proof creation timestamp
    created: timestamp("created", { withTimezone: true }),

    // W3C VC 2.1 Verification method (key identifier or URL)
    verificationMethod: text("verification_method"),

    // W3C VC 2.1 Purpose of the proof
    proofPurpose: text("proof_purpose"),

    // W3C VC 2.1 REQUIRED: The cryptographic proof value
    proofValue: text("proof_value").notNull(),

    // Challenge for presentation proofs (prevents replay attacks)
    challenge: text("challenge"),

    // Domain for proof binding (prevents cross-domain attacks)
    domain: text("domain"),

    // Complete proof object as JSON for full W3C compliance
    rawProof: jsonb("raw_proof").notNull(),
  },
  (table) => ({
    // Ensure proof belongs to either a credential or presentation, but not both
    proofOwnership: check(
      "proof_ownership",
      `(${table.credentialId} IS NOT NULL AND ${table.presentationId} IS NULL) OR ` +
        `(${table.credentialId} IS NULL AND ${table.presentationId} IS NOT NULL)`,
    ),
  }),
);

export const idxProofsCredential = index("idx_proofs_credential").on(
  proofs.credentialId,
);

// Proof lookups by presentation
export const idxProofsPresentation = index("idx_proofs_presentation").on(
  proofs.presentationId,
);

// Verification method lookups for key resolution
export const idxProofsVerificationMethod = index(
  "idx_proofs_verification_method",
).on(proofs.verificationMethod);

export type Proof = typeof proofs.$inferSelect;
export type NewProof = typeof proofs.$inferInsert;
