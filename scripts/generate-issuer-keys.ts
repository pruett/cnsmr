/**
 * CLI Script: Generate Issuer Keys
 *
 * Usage:
 *   pnpm tsx scripts/generate-issuer-keys.ts --did "did:web:example.com" [--legacy]
 *
 * Generates W3C VC 2.1 compliant cryptographic key pairs for issuers
 */

import "dotenv/config";
import { parseArgs } from "node:util";
import {
  generateEd25519KeyPair,
  generateLegacyEd25519KeyPair,
  createIssuerKeyMaterial,
  type VerificationMethod,
} from "../src/lib/crypto/key-generation";
import {
  encryptPrivateKey,
  prepareKeyMaterialForStorage,
} from "../src/lib/crypto/key-storage";

interface CliArgs {
  did: string;
  legacy?: boolean;
  output?: "json" | "table";
}

async function main() {
  const { values } = parseArgs({
    options: {
      did: {
        type: "string",
        short: "d",
      },
      legacy: {
        type: "boolean",
        default: false,
      },
      output: {
        type: "string",
        default: "table",
      },
    },
  });

  if (!values.did) {
    console.error("Error: --did is required");
    console.error(
      'Usage: pnpm tsx scripts/generate-issuer-keys.ts --did "did:web:example.com"',
    );
    process.exit(1);
  }

  const args = values as CliArgs;

  console.log("🔐 Generating W3C VC 2.1 Compliant Key Pair...\n");
  console.log(`DID: ${args.did}`);
  console.log(
    `Format: ${args.legacy ? "Ed25519VerificationKey2020 (Legacy)" : "Multikey (Recommended)"}\n`,
  );

  try {
    // Generate key pair
    const keyMaterial = await createIssuerKeyMaterial(args.did);
    const primaryKey = keyMaterial.publicKeys[0];
    const keyId = primaryKey.id.split("#")[1];

    console.log({ keyMaterial, primaryKey, keyId });
    // Prepare for storage
    const storageData = prepareKeyMaterialForStorage(
      keyMaterial.publicKeys,
      keyMaterial.privateKey,
      keyId,
    );

    if (args.output === "json") {
      // JSON output for programmatic use
      console.log(
        JSON.stringify(
          {
            didIdentifier: args.did,
            publicKeys: storageData.publicKeys,
            encryptedPrivateKeys: storageData.encryptedPrivateKeys,
          },
          null,
          2,
        ),
      );
    } else {
      // Human-readable table output
      console.log("✅ Key Generation Successful!\n");
      console.log(
        "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      );
      console.log("PUBLIC KEY (Store in issuers.public_keys column)");
      console.log(
        "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      );
      console.log(JSON.stringify(storageData.publicKeys, null, 2));
      console.log(
        "\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      );
      console.log(
        "ENCRYPTED PRIVATE KEY (Store in secure column - NOT public_keys!)",
      );
      console.log(
        "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      );
      console.log(JSON.stringify(storageData.encryptedPrivateKeys, null, 2));
      console.log(
        "\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      );
      console.log(
        "RAW PRIVATE KEY (⚠️  NEVER STORE IN DATABASE - Use HSM/Vault)",
      );
      console.log(
        "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
      );
      console.log(
        `secretKeyMultibase: ${keyMaterial.privateKey.substring(0, 20)}...`,
      );
      console.log("\n⚠️  Security Warnings:");
      console.log(
        "  1. Store private keys in a Hardware Security Module (HSM) or Key Vault",
      );
      console.log("  2. NEVER commit private keys to version control");
      console.log(
        "  3. Set PRIVATE_KEY_ENCRYPTION_KEY environment variable for encryption",
      );
      console.log("  4. Implement key rotation policies");
      console.log("  5. Audit all access to private keys\n");

      console.log("📝 SQL Insert Example:");
      console.log(
        `
INSERT INTO issuers (did_identifier, public_keys, encrypted_private_keys)
VALUES (
  '${args.did}',
  '${JSON.stringify(storageData.publicKeys)}'::jsonb,
  '${JSON.stringify(storageData.encryptedPrivateKeys)}'::jsonb
);
      `.trim(),
      );
    }
  } catch (error) {
    console.error("\n❌ Key generation failed:");
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

main().catch(console.error);
