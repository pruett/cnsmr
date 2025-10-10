# Database Population Flow for W3C Verifiable Credentials System

**Version**: 1.0
**Updated**: September 29, 2025
**Purpose**: Step-by-step guide to populate database tables in correct dependency order

This document provides the chronological order for populating database tables to create a complete, valid W3C VC 2.1 compliant verifiable credential with status management, proofs, and commerce integration.

---

## Prerequisites

Before beginning data population, ensure:
- Database schema is fully migrated
- All foreign key constraints are active
- Cryptographic key pairs are generated for issuers

---

## Dependency Tree Overview

```
Independent (No Dependencies):
├── 1. Issuers
├── 2. Subjects
├── 3. Holders
├── 4. Credential Schemas
└── 5. Merchants

Dependent on Issuers:
└── 6. Credential Status Lists

Dependent on Multiple Tables:
├── 7. Verifiable Credentials (→ issuers, subjects, schemas, merchants)
└── 8. Products (→ merchants)

Dependent on Verifiable Credentials:
├── 9. Credential Status Entries (→ credentials, status_lists)
├── 10. Proofs (→ credentials)
├── 11. Holder Credentials (→ holders, credentials)
└── 12. Product Credentials (→ products, credentials)

Dependent on Holders:
└── 13. Verifiable Presentations (→ holders)

Dependent on Presentations:
└── 14. Presentation Proofs (→ presentations)
```

---

## 1. Issuers

**Purpose**: Create the authority that will issue verifiable credentials

**Required Information**:
- `didIdentifier` (text, unique): Decentralized Identifier (e.g., `"did:example:123456789abcdefghi"`)
- `publicKeys` (jsonb): Cryptographic public keys for signature verification
- `name` (text, optional): Human-readable issuer name
- `description` (text, optional): Issuer description
- `status` (enum, default: "active"): One of `active`, `suspended`, `revoked`
- `metadata` (jsonb, default: `{}`): Additional issuer information

**Example**:
```json
{
  "didIdentifier": "did:example:issuer123",
  "name": "Example University",
  "description": "Accredited university issuing degree credentials",
  "publicKeys": {
    "keys": [
      {
        "id": "did:example:issuer123#key-1",
        "type": "Ed25519VerificationKey2020",
        "controller": "did:example:issuer123",
        "publicKeyMultibase": "z6MkpTHR8..."
      }
    ]
  },
  "status": "active",
  "metadata": {
    "website": "https://example.edu",
    "country": "US"
  }
}
```

**Save the returned `id` as `issuerId`**

---

## 2. Subjects

**Purpose**: Create the entity about whom claims will be made

**Required Information**:
- `identifier` (text, unique): Subject identifier (DID, URL, or other)
- `name` (text, optional): Human-readable subject name
- `subjectType` (text, default: "individual"): Type of subject (e.g., "individual", "organization", "device")
- `metadata` (jsonb, default: `{}`): Additional subject information

**Example**:
```json
{
  "identifier": "did:example:subject456",
  "name": "Jane Doe",
  "subjectType": "individual",
  "metadata": {
    "dateOfBirth": "1990-01-01",
    "nationality": "US"
  }
}
```

**Save the returned `id` as `subjectId`**

---

## 3. Holders

**Purpose**: Create the entity that will possess and present credentials

**Required Information**:
- `didIdentifier` (text, unique): Holder's decentralized identifier
- `name` (text, optional): Human-readable holder name
- `metadata` (jsonb, default: `{}`): Additional holder information

**Note**: In many cases, the holder and subject are the same entity (e.g., Jane Doe holds a credential about herself)

**Example**:
```json
{
  "didIdentifier": "did:example:holder789",
  "name": "Jane Doe",
  "metadata": {
    "walletType": "mobile",
    "walletVersion": "2.1.0"
  }
}
```

**Save the returned `id` as `holderId`**

---

## 4. Credential Schemas

**Purpose**: Define the structure and validation rules for credentials

**Required Information**:
- `schemaUrl` (text, unique): URL identifier for the schema
- `schemaName` (text): Human-readable schema name
- `schemaVersion` (text, default: "1.0"): Schema version
- `schemaDefinition` (jsonb): JSON Schema definition
- `isActive` (boolean, default: true): Schema lifecycle status

**Example**:
```json
{
  "schemaUrl": "https://example.edu/schemas/degree-v1.json",
  "schemaName": "University Degree Credential",
  "schemaVersion": "1.0",
  "isActive": true,
  "schemaDefinition": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "degree": {
        "type": "object",
        "properties": {
          "type": { "type": "string" },
          "name": { "type": "string" },
          "degreeType": { "type": "string" }
        },
        "required": ["type", "name"]
      }
    },
    "required": ["degree"]
  }
}
```

**Save the returned `id` as `schemaId`**

---

## 5. Merchants

**Purpose**: Create merchant entities for commerce integration (optional for basic VC flow)

**Required Information**:
- `name` (text): Merchant name
- `description` (text, optional): Merchant description
- `metadata` (jsonb, default: `{}`): Additional merchant information

**Example**:
```json
{
  "name": "Premium Education Platform",
  "description": "Online learning platform requiring degree verification",
  "metadata": {
    "website": "https://premiumedu.com",
    "category": "education"
  }
}
```

**Save the returned `id` as `merchantId`**

---

## 6. Credential Status Lists

**Purpose**: Create BitstringStatusList for privacy-preserving status management

**Dependencies**: `issuerId` from step 1

**Required Information**:
- `statusListUrl` (text, unique): Public URL where status list will be published
- `statusPurpose` (enum): One of `revocation`, `suspension`, `refresh`, `message`
- `bitstringCompressed` (bytea): GZIP-compressed bitstring (hex string format)
- `bitstringSize` (integer, default: 131072): Size in bits (minimum 131,072)
- `issuerId` (uuid): Reference to issuer from step 1

**Bitstring Creation**:
1. Create a bitstring of minimum 131,072 bits (16,384 bytes) initialized to all zeros
2. GZIP compress the bitstring
3. Convert to hex string format

**Example**:
```json
{
  "statusListUrl": "https://example.edu/status/1",
  "statusPurpose": "revocation",
  "issuerId": "[issuerId from step 1]",
  "bitstringSize": 131072,
  "bitstringCompressed": "[hex-encoded gzip compressed bitstring]"
}
```

**Create two status lists per issuer**:
- One for `revocation` (permanent status changes)
- One for `suspension` (temporary status changes)

**Save the returned `id` values as `revocationListId` and `suspensionListId`**

---

## 7. Verifiable Credentials

**Purpose**: Create the actual W3C VC 2.1 compliant verifiable credential

**Dependencies**:
- `issuerId` from step 1
- `subjectId` from step 2 (optional)
- `schemaId` from step 4 (optional)
- `merchantId` from step 5 (optional)

**Required Information**:
- `context` (jsonb): W3C VC context array (REQUIRED)
- `type` (jsonb): Type array including "VerifiableCredential" (REQUIRED)
- `issuerId` (uuid): Reference to issuer (REQUIRED)
- `credentialSubject` (jsonb): Claims about the subject (REQUIRED)
- `rawCredential` (jsonb): Complete credential JSON (REQUIRED)
- `credentialId` (text, optional): Unique credential identifier
- `subjectId` (uuid, optional): Reference to subject
- `schemaId` (uuid, optional): Reference to schema
- `merchantId` (uuid, optional): Reference to merchant
- `validFrom` (timestamp, optional): Credential validity start
- `validUntil` (timestamp, optional): Credential validity end
- `name` (text, optional): Human-readable name
- `description` (text, optional): Credential description

**Example**:
```json
{
  "credentialId": "https://example.edu/credentials/3732",
  "context": [
    "https://www.w3.org/2018/credentials/v1",
    "https://www.w3.org/2018/credentials/examples/v1"
  ],
  "type": [
    "VerifiableCredential",
    "UniversityDegreeCredential"
  ],
  "issuerId": "[issuerId from step 1]",
  "subjectId": "[subjectId from step 2]",
  "schemaId": "[schemaId from step 4]",
  "credentialSubject": {
    "id": "did:example:subject456",
    "degree": {
      "type": "BachelorDegree",
      "name": "Bachelor of Science and Arts",
      "degreeType": "Undergraduate"
    }
  },
  "validFrom": "2023-01-01T00:00:00Z",
  "validUntil": "2033-01-01T00:00:00Z",
  "name": "Bachelor Degree",
  "description": "University degree credential",
  "rawCredential": {
    "@context": [
      "https://www.w3.org/2018/credentials/v1",
      "https://www.w3.org/2018/credentials/examples/v1"
    ],
    "id": "https://example.edu/credentials/3732",
    "type": [
      "VerifiableCredential",
      "UniversityDegreeCredential"
    ],
    "issuer": "did:example:issuer123",
    "issuanceDate": "2023-01-01T00:00:00Z",
    "credentialSubject": {
      "id": "did:example:subject456",
      "degree": {
        "type": "BachelorDegree",
        "name": "Bachelor of Science and Arts"
      }
    }
  }
}
```

**Save the returned `id` as `credentialId`**

---

## 8. Products (SKIP THIS STEP: NO LONGER RELEVANT)

**Purpose**: Create products that can be gated by credentials (optional for basic VC flow)

**Dependencies**: `merchantId` from step 5

**Required Information**:
- `merchantId` (uuid): Reference to merchant (REQUIRED)
- `name` (text): Product name (REQUIRED)
- `priceInCents` (bigint): Price in cents (REQUIRED)
- `description` (text, optional): Product description

**Example**:
```json
{
  "merchantId": "[merchantId from step 5]",
  "name": "Advanced Machine Learning Course",
  "description": "Graduate-level ML course requiring bachelor degree",
  "priceInCents": 49900
}
```

**Save the returned `id` as `productId`**

---

## 9. Credential Status Entries

**Purpose**: Map credentials to positions in status list bitstrings

**Dependencies**:
- `credentialId` from step 7
- `revocationListId` and `suspensionListId` from step 6

**Required Information**:
- `credentialId` (uuid): Reference to credential (REQUIRED)
- `statusListId` (uuid): Reference to status list (REQUIRED)
- `statusListIndex` (integer): Bit position in bitstring (REQUIRED, must be unique per list)
- `statusPurpose` (enum): Must match status list purpose (REQUIRED)
- `statusSize` (integer, default: 1): Size in bits
- `currentStatus` (boolean, default: false): Current status (false = valid, true = revoked/suspended)

**Create TWO entries per credential** (one for each purpose):

**Revocation Entry**:
```json
{
  "credentialId": "[credentialId from step 7]",
  "statusListId": "[revocationListId from step 6]",
  "statusListIndex": 12345,
  "statusPurpose": "revocation",
  "statusSize": 1,
  "currentStatus": false
}
```

**Suspension Entry**:
```json
{
  "credentialId": "[credentialId from step 7]",
  "statusListId": "[suspensionListId from step 6]",
  "statusListIndex": 67890,
  "statusPurpose": "suspension",
  "statusSize": 1,
  "currentStatus": false
}
```

**Important**:
- `statusListIndex` must be randomly assigned for privacy
- `statusListIndex` must be unique within each status list
- `statusPurpose` must match the parent status list's purpose

---

## 10. Proofs

**Purpose**: Add cryptographic proof to the credential

**Dependencies**: `credentialId` from step 7

**Required Information**:
- `credentialId` (uuid): Reference to credential (REQUIRED)
- `proofType` (text): Proof mechanism type (REQUIRED)
- `proofValue` (text): Cryptographic proof value (REQUIRED)
- `rawProof` (jsonb): Complete proof object (REQUIRED)
- `cryptosuite` (text, optional): Cryptographic suite used
- `created` (timestamp, optional): Proof creation time
- `verificationMethod` (text, optional): Key identifier
- `proofPurpose` (text, optional): Purpose of proof
- `challenge` (text, optional): Challenge for presentation proofs
- `domain` (text, optional): Domain binding

**Example**:
```json
{
  "credentialId": "[credentialId from step 7]",
  "proofType": "DataIntegrityProof",
  "cryptosuite": "eddsa-2022",
  "created": "2023-01-01T00:00:00Z",
  "verificationMethod": "did:example:issuer123#key-1",
  "proofPurpose": "assertionMethod",
  "proofValue": "z3FXQjecWRwCY6Hxu...base58btc-encoded-signature",
  "rawProof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-2022",
    "created": "2023-01-01T00:00:00Z",
    "verificationMethod": "did:example:issuer123#key-1",
    "proofPurpose": "assertionMethod",
    "proofValue": "z3FXQjecWRwCY6Hxu..."
  }
}
```

**Note**: Proofs must be attached to EITHER a credential OR a presentation, not both

---

## 11. Holder Credentials

**Purpose**: Associate credential with a holder (add to holder's wallet)

**Dependencies**:
- `holderId` from step 3
- `credentialId` from step 7

**Required Information**:
- `holderId` (uuid): Reference to holder (REQUIRED)
- `credentialId` (uuid): Reference to credential (REQUIRED)
- `acquiredAt` (timestamp, default: now): When holder acquired credential

**Example**:
```json
{
  "holderId": "[holderId from step 3]",
  "credentialId": "[credentialId from step 7]",
  "acquiredAt": "2023-01-01T12:00:00Z"
}
```

**Note**: This represents the credential being added to the holder's digital wallet

---

## 12. Product Credentials

**Purpose**: Link products to required credentials (credential-gated commerce)

**Dependencies**:
- `productId` from step 8
- `credentialId` from step 7

**Required Information**:
- `productId` (uuid): Reference to product (REQUIRED)
- `credentialId` (uuid): Reference to credential (REQUIRED)
- `associatedAt` (timestamp, default: now): Association timestamp

**Example**:
```json
{
  "productId": "[productId from step 8]",
  "credentialId": "[credentialId from step 7]",
  "associatedAt": "2023-01-01T12:00:00Z"
}
```

**Note**: This means the product requires the specified credential type for purchase/access

---

## 13. Verifiable Presentations

**Purpose**: Create presentation when holder presents credentials to verifier

**Dependencies**: `holderId` from step 3 (optional)

**Required Information**:
- `type` (jsonb, default: `["VerifiablePresentation"]`): Type array (REQUIRED)
- `rawPresentation` (jsonb): Complete presentation JSON (REQUIRED)
- `presentationId` (text, optional): Unique presentation identifier
- `holderId` (uuid, optional): Reference to holder
- `verifierIdentifier` (text, optional): Verifier DID or URL
- `context` (jsonb, default: W3C context): JSON-LD context
- `expiresAt` (timestamp, optional): Short-lived expiration
- `challenge` (text, optional): Verifier's challenge
- `domain` (text, optional): Domain binding

**Example**:
```json
{
  "presentationId": "https://example.com/presentations/9876",
  "type": ["VerifiablePresentation"],
  "holderId": "[holderId from step 3]",
  "verifierIdentifier": "did:example:verifier999",
  "context": [
    "https://www.w3.org/2018/credentials/v1"
  ],
  "expiresAt": "2023-01-01T13:00:00Z",
  "challenge": "abc123xyz",
  "domain": "example.com",
  "rawPresentation": {
    "@context": ["https://www.w3.org/2018/credentials/v1"],
    "type": ["VerifiablePresentation"],
    "holder": "did:example:holder789",
    "verifiableCredential": []
  }
}
```

**Save the returned `id` as `presentationId`**

---

## 14. Presentation Credentials

**Purpose**: Link credentials to presentation (which credentials are being presented)

**Dependencies**:
- `presentationId` from step 13
- `credentialId` from step 7

**Required Information**:
- `presentationId` (uuid): Reference to presentation (REQUIRED)
- `credentialId` (uuid): Reference to credential (REQUIRED)
- `includedAt` (timestamp, default: now): Inclusion timestamp

**Example**:
```json
{
  "presentationId": "[presentationId from step 13]",
  "credentialId": "[credentialId from step 7]",
  "includedAt": "2023-01-01T12:30:00Z"
}
```

---

## 15. Presentation Proofs

**Purpose**: Add cryptographic proof to the presentation

**Dependencies**: `presentationId` from step 13

**Required Information**:
- `presentationId` (uuid): Reference to presentation (REQUIRED)
- `proofType` (text): Proof mechanism type (REQUIRED)
- `proofValue` (text): Cryptographic proof value (REQUIRED)
- `rawProof` (jsonb): Complete proof object (REQUIRED)
- `challenge` (text, recommended): Challenge from verifier
- `domain` (text, recommended): Domain binding
- Other fields same as credential proofs

**Example**:
```json
{
  "presentationId": "[presentationId from step 13]",
  "proofType": "DataIntegrityProof",
  "cryptosuite": "eddsa-2022",
  "created": "2023-01-01T12:30:00Z",
  "verificationMethod": "did:example:holder789#key-1",
  "proofPurpose": "authentication",
  "challenge": "abc123xyz",
  "domain": "example.com",
  "proofValue": "z58DAdFfa9SkqZMVPxAQpic7ndSayn1PzZs6ZjWp1CktyGesjuTSwRdoWhAfGFCF5bppETSTojQCrfFPP2oumHKtz",
  "rawProof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-2022",
    "challenge": "abc123xyz",
    "domain": "example.com",
    "proofValue": "z58DAdFfa9SkqZMVPxAQpic7ndSayn1PzZs6ZjWp1CktyGesjuTSwRdoWhAfGFCF5bppETSTojQCrfFPP2oumHKtz"
  }
}
```

---

## Summary: Minimum Viable Credential Flow

For a basic W3C VC 2.1 compliant credential with status management, populate in this order:

1. **Issuer** → Get `issuerId`
2. **Subject** → Get `subjectId`
3. **Holder** → Get `holderId`
4. **Credential Schema** (optional) → Get `schemaId`
5. **Credential Status Lists** (2x: revocation + suspension) → Get status list IDs
6. **Verifiable Credential** → Get `credentialId`
7. **Credential Status Entries** (2x: one per purpose) → Link credential to status lists
8. **Proof** → Sign the credential
9. **Holder Credentials** → Add credential to holder's wallet

**Optional Commerce Extension**:
10. **Merchant** → Get `merchantId`
11. **Product** → Get `productId`
12. **Product Credentials** → Gate product access with credential

**Optional Presentation Flow**:
13. **Verifiable Presentation** → Get `presentationId`
14. **Presentation Credentials** → Include credentials in presentation
15. **Presentation Proof** → Sign the presentation

---

## Validation Checklist

After populating, verify:

- ✅ Credential has valid `@context` array
- ✅ Credential `type` includes "VerifiableCredential"
- ✅ Credential has both revocation and suspension status entries
- ✅ Status list indices are unique within their lists
- ✅ Status entry purposes match their parent list purposes
- ✅ Credential has at least one cryptographic proof
- ✅ `validUntil` > `validFrom` (if both present)
- ✅ All foreign key references are valid
- ✅ Bitstring size ≥ 131,072 bits
- ✅ Holder possesses the credential via `holder_credentials`

---

## Status Update Flow

To revoke or suspend a credential after creation:

1. Fetch the credential's status entry for the desired purpose
2. Update `currentStatus` to `true` in `credential_status_entries`
3. Decompress the bitstring from `credential_status_lists`
4. Set the bit at `statusListIndex` to `1`
5. Recompress the bitstring
6. Update `bitstringCompressed` in `credential_status_lists`
7. Update `updatedAt` timestamp
8. Commit transaction atomically

**Privacy Note**: Verifiers download the entire compressed bitstring and check locally, preventing individual credential tracking.
