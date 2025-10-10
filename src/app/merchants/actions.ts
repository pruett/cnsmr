"use server";

import { db } from "@/db";
import { issuers } from "@/db/schema/issuers";
import { merchants } from "@/db/schema/merchants";
import { credentialStatusLists } from "@/db/schema/credential-status-lists";
import * as Ed25519Multikey from "@digitalbazaar/ed25519-multikey";
import { prepareKeyMaterialForStorage } from "@/lib/crypto/key-storage";
import { revalidatePath } from "next/cache";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
import { v7 as uuidv7 } from "uuid";

const gzipAsync = promisify(gzip);

/**
 * Generates a W3C DID (Decentralized Identifier) from merchant name
 * Format: did:web:{normalized-merchant-name}
 */
function generateDid(merchantName: string): string {
  const slug = merchantName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `did:web:${slug}`;
}

/**
 * Generates an empty compressed bitstring for credential status lists
 * Per W3C VC Status List 2021 specification:
 * - Minimum size: 131,072 bits (16,384 bytes)
 * - All bits initialized to 0 (all credentials valid by default)
 * - GZIP compressed for efficient storage and transfer
 * - Returns hex-encoded compressed data for bytea storage
 */
async function generateEmptyCompressedBitstring(): Promise<string> {
  // Create bitstring: 131,072 bits = 16,384 bytes, all zeros
  const bitstringSize = 131072;
  const byteSize = bitstringSize / 8; // 16,384 bytes
  const emptyBitstring = Buffer.alloc(byteSize, 0);

  // GZIP compress the bitstring
  const compressed = await gzipAsync(emptyBitstring);

  // Return as hex string (bytea custom type will handle Buffer conversion)
  return compressed.toString("hex");
}

export async function createMerchant(formData: FormData): Promise<void> {
  try {
    const name = formData.get("name") as string;
    const description = formData.get("description") as string;

    // Validate required fields
    if (!name || name.trim() === "") {
      throw new Error("Merchant name is required");
    }

    // Step 1: Generate DID from merchant name
    const did = generateDid(name);
    console.log(`🔐 Generating DID: ${did}`);

    // Step 2: Generate cryptographic key pairs (W3C VC 2.1 compliant)
    console.log("🔑 Generating Ed25519 key pairs...");

    // Per W3C DID Core spec: verification method ID must be a complete DID URL with fragment
    // Format: did:web:example#assertion-key
    // This key is used for signing verifiable credentials (proofPurpose: "assertionMethod")
    const verificationMethodId = `${did}#assertion-key`;

    const keyPair = await Ed25519Multikey.generate({
      id: verificationMethodId, // Complete DID URL with fragment
      controller: did, // The DID that controls this key
    });

    // Export public key in W3C-compliant format
    const publicKey = await keyPair.export({
      publicKey: true,
      secretKey: false,
    });

    // Export private key (MUST be stored securely)
    const privateKey = await keyPair.export({
      publicKey: false,
      secretKey: true,
      includeContext: false,
    });

    // Structure key material for storage
    // The publicKey.id should now include the fragment (e.g., "did:web:acme-corp#key-1")
    const keyMaterial = {
      publicKeys: [
        {
          id: publicKey.id,
          type: "Multikey" as const,
          controller: publicKey.controller,
          publicKeyMultibase: publicKey.publicKeyMultibase,
        },
      ],
      privateKey: privateKey.secretKeyMultibase,
    };

    // Step 3: Encrypt private keys for secure storage
    console.log("🔒 Encrypting private keys...");
    // Extract the fragment identifier (e.g., "key-1" from "did:web:acme-corp#key-1")
    const keyId = keyMaterial.publicKeys[0].id.split("#")[1];
    const storageData = prepareKeyMaterialForStorage(
      keyMaterial.publicKeys,
      keyMaterial.privateKey,
      keyId,
    );

    // Step 4: Create issuer record
    console.log("💾 Creating issuer record...");
    const [issuer] = await db
      .insert(issuers)
      .values({
        did,
        name: name,
        description: description,
        publicKeys: storageData.publicKeys,
        encryptedPrivateKeys: storageData.encryptedPrivateKeys,
        status: "active",
      })
      .returning();

    // Step 5: Create credential status lists (revocation + suspension)
    // Per W3C VC 2.1 specification, each issuer needs BitstringStatusLists
    // for privacy-preserving credential status checking
    console.log("📋 Creating credential status lists...");

    // Generate empty compressed bitstring (131,072 bits, all zeros, gzip compressed)
    const emptyBitstring = await generateEmptyCompressedBitstring();

    // Generate unique URLs for status list endpoints
    // These will be served at /api/status-lists/{id}
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const revocationListId = uuidv7();
    const suspensionListId = uuidv7();

    // Create two status lists per issuer (recommended pattern):
    // 1. Revocation list - for permanent credential invalidation
    // 2. Suspension list - for temporary credential invalidation
    await db.insert(credentialStatusLists).values([
      {
        issuerId: issuer.id,
        statusPurpose: "revocation",
        statusListUrl: `${baseUrl}/api/status-lists/${revocationListId}`,
        bitstringCompressed: emptyBitstring,
        bitstringSize: 131072,
      },
      {
        issuerId: issuer.id,
        statusPurpose: "suspension",
        statusListUrl: `${baseUrl}/api/status-lists/${suspensionListId}`,
        bitstringCompressed: emptyBitstring,
        bitstringSize: 131072,
      },
    ]);

    // Step 6: Create merchant record with issuer reference
    console.log("🏪 Creating merchant record...");
    const [merchant] = await db
      .insert(merchants)
      .values({
        issuerId: issuer.id,
        name: name,
        description: description,
      })
      .returning();

    console.log("✅ Successfully created issuer:", issuer.id);
    console.log("✅ Successfully created credential status lists");
    console.log("✅ Successfully created merchant:", merchant.id);
    console.log(`📋 DID: ${issuer.did}`);

    revalidatePath("/merchants");
  } catch (error) {
    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("ENCRYPTION_KEY")) {
        console.error(
          "❌ Missing encryption key. Set PRIVATE_KEY_ENCRYPTION_KEY environment variable.",
        );
        throw new Error(
          "Server configuration error: encryption key not configured",
        );
      }

      if (
        error.message.includes("duplicate key") ||
        error.message.includes("unique constraint")
      ) {
        console.error("❌ DID already exists:", error.message);
        throw new Error(
          "A merchant with this name already exists. Please choose a different name.",
        );
      }
    }

    console.error("❌ Failed to create merchant:", error);
    throw error;
  }
}
