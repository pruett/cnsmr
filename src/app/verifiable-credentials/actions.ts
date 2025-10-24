"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { v7 as uuidv7 } from "uuid";
import { db } from "@/db";
import { credentialStatusEntries } from "@/db/schema/credential-status-entries";
import { credentialStatusLists } from "@/db/schema/credential-status-lists";
import { proofs } from "@/db/schema/proofs";
import { verifiableCredentials } from "@/db/schema/verifiable-credentials";

function constructCredential({
  id,
  context,
  type,
  issuerId,
  subjectId,
  schemaId,
}: {
  id: string;
  context: string[];
  type: string[];
  issuerId: string;
  subjectId: string;
  schemaId: string;
}) {
  return {
    "@context": context,
    id,
    type,
    issuer: issuerId,
    subject: subjectId,
    schema: schemaId,
    issuanceDate: new Date().toISOString(),
  };
}

/**
 * Gets existing status list for an issuer and purpose.
 * Status lists should already exist (created during merchant/issuer setup).
 *
 * @param issuerId - UUID of the issuer
 * @param purpose - Status purpose ('revocation' or 'suspension')
 * @returns Status list record
 * @throws Error if status list not found
 */
async function getStatusList(
  issuerId: string,
  purpose: "revocation" | "suspension",
) {
  const [statusList] = await db
    .select()
    .from(credentialStatusLists)
    .where(
      and(
        eq(credentialStatusLists.issuerId, issuerId),
        eq(credentialStatusLists.statusPurpose, purpose),
      ),
    )
    .limit(1);

  if (!statusList) {
    throw new Error(
      `Status list not found for issuer ${issuerId} with purpose ${purpose}. ` +
        `Status lists must be created during merchant/issuer setup.`,
    );
  }

  return statusList;
}

/**
 * Assigns a cryptographically random status list index with collision detection.
 * Implements W3C privacy guidance on random index assignment (Section 6.5).
 *
 * Random assignment prevents:
 * - Temporal correlation (inferring credential issuance order)
 * - Group size leakage (revealing number of issued credentials)
 * - Cohort identification (grouping credentials by index proximity)
 *
 * @param statusListId - UUID of the status list
 * @param maxRetries - Maximum collision retry attempts (default: 10)
 * @returns Unique random index within status list capacity
 * @throws Error if unable to find available index after max retries
 */
async function assignRandomStatusListIndex(
  statusListId: string,
  maxRetries: number = 10,
): Promise<number> {
  // Get status list capacity
  const [statusList] = await db
    .select({ bitstringSize: credentialStatusLists.bitstringSize })
    .from(credentialStatusLists)
    .where(eq(credentialStatusLists.id, statusListId))
    .limit(1);

  if (!statusList) {
    throw new Error(`Status list ${statusListId} not found`);
  }

  const capacity = statusList.bitstringSize;

  // Attempt random assignment with collision detection
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    // Cryptographically secure random number
    const randomArray = new Uint32Array(1);
    crypto.getRandomValues(randomArray);
    const randomValue = randomArray[0];
    const randomIndex = Math.floor((randomValue / 2 ** 32) * capacity);

    // Check for collision
    const collision = await db
      .select({ id: credentialStatusEntries.id })
      .from(credentialStatusEntries)
      .where(
        and(
          eq(credentialStatusEntries.statusListId, statusListId),
          eq(credentialStatusEntries.statusListIndex, randomIndex),
        ),
      )
      .limit(1);

    if (collision.length === 0) {
      return randomIndex;
    }
  }

  throw new Error(
    `Failed to assign random index after ${maxRetries} attempts. ` +
      `Status list may be approaching capacity.`,
  );
}

/**
 * Creates status entries for a verifiable credential.
 * Implements W3C BitstringStatusList specification requirements:
 * - Random index assignment for privacy (Section 6.5)
 * - Separate status lists per purpose (Example 1)
 * - Support for multiple status entries (Section 4)
 *
 * Creates TWO status entries per credential:
 * 1. Revocation entry: Permanent, irreversible invalidation
 * 2. Suspension entry: Temporary, reversible invalidation
 *
 * @param credentialId - UUID of the credential
 * @param issuerId - UUID of the issuing entity
 * @returns Array of created status entries
 */
async function createCredentialStatusEntries(
  credentialId: string,
  issuerId: string,
) {
  // Get existing status lists (should have been created during merchant/issuer setup)
  const [revocationList, suspensionList] = await Promise.all([
    getStatusList(issuerId, "revocation"),
    getStatusList(issuerId, "suspension"),
  ]);

  // Assign random indices with collision detection
  const [revocationIndex, suspensionIndex] = await Promise.all([
    assignRandomStatusListIndex(revocationList.id),
    assignRandomStatusListIndex(suspensionList.id),
  ]);

  // Create both entries
  const entries = await db
    .insert(credentialStatusEntries)
    .values([
      {
        credentialId,
        statusListId: revocationList.id,
        statusListIndex: revocationIndex,
        statusPurpose: "revocation",
        statusSize: 1,
        currentStatus: false, // false = not revoked (0 bit)
      },
      {
        credentialId,
        statusListId: suspensionList.id,
        statusListIndex: suspensionIndex,
        statusPurpose: "suspension",
        statusSize: 1,
        currentStatus: false, // false = not suspended (0 bit)
      },
    ])
    .returning();

  return entries;
}

/**
 * Creates a cryptographic proof for a verifiable credential.
 * Implements W3C VC 2.1 Data Integrity proof requirements (Section 4.12).
 *
 * Uses:
 * - proofType: "DataIntegrityProof" (W3C standard)
 * - cryptosuite: "eddsa-rdfc-2022" (Ed25519 with RDF canonicalization)
 * - proofPurpose: "assertionMethod" (for credential issuance)
 *
 * Note: challenge and domain are omitted for credential proofs.
 * They are only used for presentation proofs to prevent replay attacks.
 *
 * @param credentialId - UUID of the credential
 * @param rawCredential - Complete credential JSON to be signed
 * @param issuerId - Issuer's DID identifier
 * @returns Created proof record
 */
async function createCredentialProof(
  credentialId: string,
  rawCredential: Record<string, unknown>,
  issuerId: string,
) {
  const now = new Date();

  // TODO: Implement actual cryptographic signing
  // For production, you'll need to:
  // 1. Canonicalize the credential using RDF Dataset Canonicalization
  // 2. Hash with SHA-256
  // 3. Create proof configuration object
  // 4. Canonicalize and hash proof configuration
  // 5. Concatenate both hashes
  // 6. Sign with Ed25519 private key (RFC8032)
  // 7. Encode signature with base-58-btc Multibase (prefix "z")
  //
  // Recommended libraries:
  // - @digitalbazaar/eddsa-rdfc-2022-cryptosuite
  // - @digitalbazaar/vc

  // Placeholder proof value (must be base-58-btc encoded in production)
  const proofValue = `z${Buffer.from(`proof_for_${credentialId}`).toString("base64").replace(/[/+=]/g, "")}`;

  // Construct verification method URL
  // Format: https://{domain}/issuers/{issuer-id}#key-{key-id}
  const verificationMethod = `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/issuers/${issuerId}#key-1`;

  const rawProof = {
    type: "DataIntegrityProof",
    cryptosuite: "eddsa-rdfc-2022",
    created: now.toISOString(),
    verificationMethod,
    proofPurpose: "assertionMethod",
    proofValue,
  };

  const [proof] = await db
    .insert(proofs)
    .values({
      credentialId,
      proofType: "DataIntegrityProof",
      cryptosuite: "eddsa-rdfc-2022",
      created: now,
      verificationMethod,
      proofPurpose: "assertionMethod",
      proofValue,
      challenge: null, // Not used for credential proofs
      domain: null, // Not used for credential proofs
      rawProof,
    })
    .returning();

  return proof;
}

export async function createVerifiableCredential(
  formData: FormData,
): Promise<void> {
  try {
    const issuerId = formData.get("issuerId") as string;
    const subjectId = formData.get("subjectId") as string;
    const schemaId = formData.get("schemaId") as string;

    // Validate required fields
    if (!issuerId || issuerId.trim() === "") {
      throw new Error("Issuer is required");
    }

    // W3C VC 2.1 Required fields
    const id = uuidv7();
    const context = [
      "https://www.w3.org/ns/credentials/v2",
      "http://localhost:3000/contexts/credentials/v1",
    ];
    const type = ["VerifiableCredential", "CNSMRCredential"];

    const rawCredential = constructCredential({
      id,
      context,
      type,
      issuerId,
      subjectId,
      schemaId,
    });

    // Step 7: Create verifiable credential
    const [credential] = await db
      .insert(verifiableCredentials)
      .values({
        id,
        issuerId,
        subjectId: subjectId || undefined,
        schemaId: schemaId || undefined,
        rawCredential,
      })
      .returning();

    // Step 9: Create credential status entries
    // Creates both revocation and suspension entries with random indices
    await createCredentialStatusEntries(credential.id, issuerId);

    // Step 10: Create cryptographic proof
    // Adds Data Integrity proof with assertionMethod purpose
    await createCredentialProof(credential.id, rawCredential, issuerId);

    revalidatePath("/verifiable-credentials");
  } catch (error) {
    // Handle specific error types
    if (error instanceof Error) {
      if (
        error.message.includes("duplicate key") ||
        error.message.includes("unique constraint")
      ) {
        console.error("❌ Credential ID already exists:", error.message);
        throw new Error(
          "A credential with this ID already exists. Please choose a different ID.",
        );
      }
    }

    console.error("❌ Failed to create verifiable credential:", error);
    throw error;
  }
}
