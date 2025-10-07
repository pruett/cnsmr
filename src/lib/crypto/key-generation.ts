/**
 * W3C VC 2.1 Compliant Key Generation Utility
 *
 * This module generates cryptographic key pairs compliant with:
 * - W3C Verifiable Credentials Data Model 2.1
 * - W3C Data Integrity EdDSA Cryptosuites v1.0 (2025 Recommendation)
 *
 * Recommended packages:
 * - @digitalbazaar/ed25519-multikey (for Multikey format - current standard)
 * - @digitalbazaar/ed25519-verification-key-2020 (for legacy support)
 */

// import * as Ed25519MultikeyModule from "@digitalbazaar/ed25519-multikey";

import * as Ed25519Multikey from "@digitalbazaar/ed25519-multikey";
import crypto from "crypto";

// // Handle both ESM and CJS module exports
// const Ed25519Multikey =
//   "Ed25519Multikey" in Ed25519MultikeyModule
//     ? Ed25519MultikeyModule.Ed25519Multikey
//     : (Ed25519MultikeyModule as any).default?.Ed25519Multikey ||
//       Ed25519MultikeyModule;

/**
 * Verification Method structure per W3C VC Data Integrity spec
 */
export interface VerificationMethod {
  id: string;
  type: "Multikey" | "Ed25519VerificationKey2020";
  controller: string;
  publicKeyMultibase: string;
}

/**
 * Key pair interface for internal use (NEVER expose secretKeyMultibase)
 */
export interface KeyPairResult {
  verificationMethod: VerificationMethod;
  secretKeyMultibase: string; // MUST be stored securely, NEVER in public keys column
}

/**
 * Generates a W3C-compliant Ed25519 key pair using Multikey format
 *
 * SPECIFICATION COMPLIANCE:
 * - Uses Ed25519 curve (eddsa-rdfc-2022 cryptosuite compatible)
 * - publicKeyMultibase starts with 'z' (base-58-btc prefix) per spec
 * - Uses Multikey prefix 0xed01 for Ed25519 public keys
 * - secretKeyMultibase uses base-58-btc encoding
 *
 * @param didIdentifier - The DID of the issuer (e.g., "did:web:example.com")
 * @param keyId - Optional key ID suffix (default: generates random ID)
 * @returns KeyPairResult with verification method and private key
 */
export async function generateEd25519KeyPair(
  didIdentifier: string,
  keyId?: string,
): Promise<KeyPairResult> {
  // Generate cryptographically secure key pair
  const keyPair = await Ed25519Multikey.generate({
    id: `${didIdentifier}#${keyId || generateKeyId()}`,
    controller: didIdentifier,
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

  return {
    verificationMethod: {
      id: publicKey.id,
      type: "Multikey" as const,
      controller: publicKey.controller,
      publicKeyMultibase: publicKey.publicKeyMultibase,
    },
    secretKeyMultibase: privateKey.secretKeyMultibase,
  };
}

/**
 * Generates a cryptographically secure random key ID
 * Format: "key-{8-char-hex}"
 */
function generateKeyId(): string {
  return `key-${crypto.randomBytes(4).toString("hex")}`;
}

/**
 * Validates that a public key multibase string is properly formatted
 *
 * Per W3C spec:
 * - MUST start with 'z' (base-58-btc prefix)
 * - MUST be at least 44 characters for Ed25519 (32 bytes + prefix encoded)
 *
 * @param publicKeyMultibase - The multibase-encoded public key
 * @returns boolean indicating validity
 */
export function validatePublicKeyMultibase(
  publicKeyMultibase: string,
): boolean {
  if (!publicKeyMultibase.startsWith("z")) {
    return false;
  }

  // Ed25519 public keys are 32 bytes, which in base58 is approximately 43-44 chars plus 'z' prefix
  if (publicKeyMultibase.length < 44) {
    return false;
  }

  return true;
}

/**
 * Example usage for populating your issuers table
 */
export async function createIssuerKeyMaterial(didIdentifier: string): Promise<{
  publicKeys: VerificationMethod[];
  privateKey: string; // Store this in secure key management system
}> {
  // Generate primary key pair (use Multikey for new implementations)
  const primaryKey = await generateEd25519KeyPair(didIdentifier, "primary");

  // Validate generated key
  if (
    !validatePublicKeyMultibase(
      primaryKey.verificationMethod.publicKeyMultibase,
    )
  ) {
    throw new Error("Generated public key is invalid");
  }

  return {
    publicKeys: [primaryKey.verificationMethod],
    privateKey: primaryKey.secretKeyMultibase,
  };
}
