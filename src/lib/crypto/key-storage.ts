/**
 * Secure Key Storage Utilities
 *
 * SECURITY BEST PRACTICES per W3C VC spec:
 * - Private keys MUST NEVER be stored in the public keys column
 * - Private keys SHOULD be stored in a Hardware Security Module (HSM) or key vault
 * - Private keys SHOULD be encrypted at rest
 * - Access to private keys MUST be audited and controlled
 */

import crypto from 'crypto';

/**
 * Environment variable names for key management
 */
export const KEY_STORAGE_ENV = {
  ENCRYPTION_KEY: 'PRIVATE_KEY_ENCRYPTION_KEY', // 32-byte hex string
  KEY_VAULT_URL: 'KEY_VAULT_URL', // Optional: Azure Key Vault, AWS KMS, etc.
} as const;

/**
 * Encrypts a private key for database storage
 *
 * IMPORTANT: This is a basic encryption approach for development.
 * For production, use:
 * - AWS KMS (Key Management Service)
 * - Azure Key Vault
 * - Google Cloud KMS
 * - HashiCorp Vault
 * - Hardware Security Modules (HSMs)
 *
 * @param secretKeyMultibase - The private key to encrypt
 * @returns Encrypted key with IV prepended
 */
export function encryptPrivateKey(secretKeyMultibase: string): string {
  const encryptionKey = process.env[KEY_STORAGE_ENV.ENCRYPTION_KEY];

  if (!encryptionKey) {
    throw new Error(
      `${KEY_STORAGE_ENV.ENCRYPTION_KEY} environment variable not set. ` +
      'Generate one with: openssl rand -hex 32'
    );
  }

  if (encryptionKey.length !== 64) {
    throw new Error('Encryption key must be 32 bytes (64 hex characters)');
  }

  const key = Buffer.from(encryptionKey, 'hex');
  const iv = crypto.randomBytes(16);

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  let encrypted = cipher.update(secretKeyMultibase, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  // Format: iv:authTag:encryptedData
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts a private key from database storage
 *
 * @param encryptedKey - The encrypted key string
 * @returns Decrypted secretKeyMultibase
 */
export function decryptPrivateKey(encryptedKey: string): string {
  const encryptionKey = process.env[KEY_STORAGE_ENV.ENCRYPTION_KEY];

  if (!encryptionKey) {
    throw new Error(`${KEY_STORAGE_ENV.ENCRYPTION_KEY} environment variable not set`);
  }

  const key = Buffer.from(encryptionKey, 'hex');
  const [ivHex, authTagHex, encryptedData] = encryptedKey.split(':');

  if (!ivHex || !authTagHex || !encryptedData) {
    throw new Error('Invalid encrypted key format');
  }

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

/**
 * Database storage recommendation for issuers table
 *
 * Add this column to your schema:
 * ```sql
 * ALTER TABLE issuers ADD COLUMN encrypted_private_keys JSONB;
 * ```
 *
 * Structure:
 * {
 *   "key-id-1": "iv:authTag:encryptedSecretKeyMultibase",
 *   "key-id-2": "iv:authTag:encryptedSecretKeyMultibase"
 * }
 */
export interface EncryptedKeyStore {
  [keyId: string]: string;
}

/**
 * Prepares key material for database insertion
 *
 * @param publicKeys - Array of verification methods (for public_keys column)
 * @param secretKeyMultibase - Private key to encrypt
 * @param keyId - Key identifier (extracted from verification method id)
 * @returns Object ready for database insertion
 */
export function prepareKeyMaterialForStorage(
  publicKeys: Array<{ id: string; type: string; controller: string; publicKeyMultibase: string }>,
  secretKeyMultibase: string,
  keyId: string
): {
  publicKeys: unknown; // JSONB column
  encryptedPrivateKeys: unknown; // JSONB column
} {
  const encryptedKey = encryptPrivateKey(secretKeyMultibase);

  return {
    publicKeys: publicKeys,
    encryptedPrivateKeys: {
      [keyId]: encryptedKey,
    },
  };
}