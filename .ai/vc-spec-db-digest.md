# W3C Verifiable Credentials 2.1 Core Database Design

**Document Version**: 2.0 (Streamlined)
**W3C VC Specification**: 2.1 (January 2025)
**Target Audience**: Database Engineers
**Created**: September 25, 2025

## Executive Summary

This document provides a streamlined, bare-essentials database design for implementing a W3C Verifiable Credentials 2.1 compliant system. It focuses solely on the core data model and essential requirements for spec compliance, providing a rock-solid foundation without advanced features.

## Table of Contents

1. [Entity Analysis & Database Models](#entity-analysis--database-models)
2. [Core Database Schema Design](#core-database-schema-design)
3. [W3C VC 2.1 Compliance Mapping](#w3c-vc-21-compliance-mapping)
4. [BitstringStatusList Implementation](#bitstringstatuslist-implementation)
5. [Performance Architecture](#performance-architecture)
6. [Implementation Examples](#implementation-examples)
7. [Compliance Checklist](#compliance-checklist)

---

## Entity Analysis & Database Models

### Primary Entities (W3C VC 2.1 Section 2.2)

Based on W3C specification analysis, the following entities require database modeling:

#### 1. **Issuer** ✅ Database Model Required
- **Role**: "A role an entity can perform by asserting claims about one or more subjects"
- **Rationale**: Persistent identity, cryptographic keys, reputation tracking
- **Relationships**: 1:many with VerifiableCredential

#### 2. **Holder** ✅ Database Model Required
- **Role**: "A role an entity might perform by possessing one or more verifiable credentials"
- **Rationale**: Credential collection management, presentation history
- **Relationships**: many:many with VerifiableCredential, 1:many with VerifiablePresentation

#### 3. **Subject** ⚠️ Context Dependent
- **Role**: "A thing about which claims are made"
- **Rationale**: Model separately if subjects differ from holders
- **Relationships**: 1:many with VerifiableCredential

#### 4. **Verifier** ⚠️ Application Dependent
- **Role**: "A role an entity performs by receiving one or more verifiable credentials"
- **Rationale**: Often session-based; model for audit trails
- **Relationships**: 1:many with VerifiablePresentation

#### 5. **VerifiableCredential** ✅ Database Model Required
- **Definition**: Core data structure containing claims
- **Rationale**: Central to VC ecosystem, requires full lifecycle management
- **Relationships**: Central hub connecting all entities

#### 6. **VerifiablePresentation** ⚠️ Use Case Dependent
- **Definition**: "Bundle of one or more verifiable credentials"
- **Rationale**: Short-lived by design, but needed for audit trails
- **Relationships**: many:many with VerifiableCredential

#### 7. **CredentialStatusEntry** ✅ Database Model Required
- **Definition**: Tracks credential revocation/suspension status
- **Rationale**: Essential for credential validity verification
- **Relationships**: 1:many with VerifiableCredential

#### 8. **Proof** ✅ Database Model Required
- **Definition**: Cryptographic integrity mechanism
- **Rationale**: Core security component, may be embedded or separate
- **Relationships**: 1:many with VerifiableCredential

#### 9. **CredentialSchema** ✅ Recommended
- **Definition**: Defines credential structure and validation rules
- **Rationale**: Schema validation and credential type management
- **Relationships**: 1:many with VerifiableCredential

---

## Core Database Schema Design

### PostgreSQL Schema Implementation

```sql
-- Core Entities

CREATE TABLE issuers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    did_identifier TEXT NOT NULL UNIQUE,
    name TEXT,
    description TEXT,
    public_keys JSONB NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'revoked'))
);

CREATE TABLE holders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    did_identifier TEXT NOT NULL UNIQUE,
    name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB DEFAULT '{}'
);

CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier TEXT NOT NULL UNIQUE,
    name TEXT,
    subject_type TEXT DEFAULT 'individual',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB DEFAULT '{}'
);

CREATE TABLE credential_schemas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schema_url TEXT NOT NULL UNIQUE,
    schema_name TEXT NOT NULL,
    schema_version TEXT DEFAULT '1.0',
    schema_definition JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

CREATE TABLE verifiable_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credential_id TEXT UNIQUE, -- Optional W3C VC ID
    context JSONB NOT NULL, -- @context array
    type JSONB NOT NULL, -- type array (MUST include "VerifiableCredential")
    issuer_id UUID NOT NULL REFERENCES issuers(id),
    subject_id UUID REFERENCES subjects(id),
    credential_subject JSONB NOT NULL,
    schema_id UUID REFERENCES credential_schemas(id),
    valid_from TIMESTAMP WITH TIME ZONE,
    valid_until TIMESTAMP WITH TIME ZONE,
    name TEXT,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    raw_credential JSONB NOT NULL, -- Complete credential as JSON

    -- Constraints per W3C VC 2.1
    CONSTRAINT valid_context CHECK (jsonb_array_length(context) > 0),
    CONSTRAINT valid_type CHECK (jsonb_array_length(type) > 0),
    CONSTRAINT valid_dates CHECK (valid_until IS NULL OR valid_from IS NULL OR valid_until > valid_from)
);

CREATE TABLE credential_status_lists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    status_list_url TEXT NOT NULL UNIQUE,
    status_purpose TEXT NOT NULL CHECK (status_purpose IN ('revocation', 'suspension')),
    bitstring_compressed BYTEA NOT NULL,
    bitstring_size INTEGER NOT NULL DEFAULT 131072, -- Minimum per spec
    issuer_id UUID NOT NULL REFERENCES issuers(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- BitstringStatusList requirements
    CONSTRAINT min_bitstring_size CHECK (bitstring_size >= 131072)
);

CREATE TABLE credential_status_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credential_id UUID NOT NULL REFERENCES verifiable_credentials(id),
    status_list_id UUID NOT NULL REFERENCES credential_status_lists(id),
    status_list_index INTEGER NOT NULL,
    status_purpose TEXT NOT NULL CHECK (status_purpose IN ('revocation', 'suspension')),
    status_size INTEGER DEFAULT 1,
    current_status BOOLEAN DEFAULT false, -- false = valid, true = revoked/suspended
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Ensure unique index per status list
    UNIQUE (status_list_id, status_list_index)
);

CREATE TABLE proofs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credential_id UUID REFERENCES verifiable_credentials(id),
    presentation_id UUID REFERENCES verifiable_presentations(id),
    proof_type TEXT NOT NULL,
    cryptosuite TEXT,
    created TIMESTAMP WITH TIME ZONE,
    verification_method TEXT,
    proof_purpose TEXT,
    proof_value TEXT NOT NULL,
    challenge TEXT,
    domain TEXT,
    raw_proof JSONB NOT NULL,

    -- Ensure proof belongs to either credential or presentation
    CONSTRAINT proof_ownership CHECK (
        (credential_id IS NOT NULL AND presentation_id IS NULL) OR
        (credential_id IS NULL AND presentation_id IS NOT NULL)
    )
);

CREATE TABLE verifiable_presentations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    presentation_id TEXT UNIQUE,
    type JSONB NOT NULL DEFAULT '["VerifiablePresentation"]',
    holder_id UUID REFERENCES holders(id),
    verifier_identifier TEXT,
    context JSONB DEFAULT '["https://www.w3.org/2018/credentials/v1"]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE, -- Short-lived
    challenge TEXT,
    domain TEXT,
    raw_presentation JSONB NOT NULL,

    -- Presentations are short-lived
    CONSTRAINT valid_presentation_lifetime CHECK (
        expires_at IS NULL OR expires_at > created_at
    )
);

-- Junction Tables

CREATE TABLE holder_credentials (
    holder_id UUID NOT NULL REFERENCES holders(id),
    credential_id UUID NOT NULL REFERENCES verifiable_credentials(id),
    acquired_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (holder_id, credential_id)
);

CREATE TABLE presentation_credentials (
    presentation_id UUID NOT NULL REFERENCES verifiable_presentations(id),
    credential_id UUID NOT NULL REFERENCES verifiable_credentials(id),
    PRIMARY KEY (presentation_id, credential_id)
);

-- Indexes for Performance

-- Core lookups
CREATE INDEX idx_credentials_issuer ON verifiable_credentials(issuer_id);
CREATE INDEX idx_credentials_subject ON verifiable_credentials(subject_id);
CREATE INDEX idx_credentials_validity ON verifiable_credentials(valid_from, valid_until);
CREATE INDEX idx_credentials_created ON verifiable_credentials(created_at);

-- Status list performance
CREATE INDEX idx_status_entries_credential ON credential_status_entries(credential_id);
CREATE INDEX idx_status_entries_list_index ON credential_status_entries(status_list_id, status_list_index);
CREATE INDEX idx_status_lists_purpose ON credential_status_lists(status_purpose);

-- Holder and presentation queries
CREATE INDEX idx_holder_credentials_holder ON holder_credentials(holder_id);
CREATE INDEX idx_presentations_holder ON verifiable_presentations(holder_id);
CREATE INDEX idx_presentations_expires ON verifiable_presentations(expires_at);

-- JSON-LD context queries (GIN indexes for JSONB)
CREATE INDEX idx_credentials_context ON verifiable_credentials USING GIN (context);
CREATE INDEX idx_credentials_type ON verifiable_credentials USING GIN (type);
CREATE INDEX idx_credentials_subject_claims ON verifiable_credentials USING GIN (credential_subject);

-- Full-text search capabilities
CREATE INDEX idx_credentials_name_search ON verifiable_credentials USING GIN (to_tsvector('english', name));
CREATE INDEX idx_credentials_description_search ON verifiable_credentials USING GIN (to_tsvector('english', description));
```


---

## W3C VC 2.1 Compliance Mapping

### Required Fields (Section 4.1)

| W3C VC Field | Database Field | Type | Constraint | Specification Reference |
|-------------|---------------|------|------------|------------------------|
| `@context` | context | JSONB/Array | NOT NULL, length > 0 | Section 4.1 |
| `type` | type | JSONB/Array | MUST include "VerifiableCredential" | Section 4.1 |
| `issuer` | issuer_id | UUID/ObjectId | NOT NULL, references issuers | Section 4.1 |
| `credentialSubject` | credential_subject | JSONB/Object | NOT NULL | Section 4.1 |

### Optional Fields (Sections 4.2-4.12)

| W3C VC Field | Database Field | Implementation Notes |
|-------------|---------------|---------------------|
| `id` | credential_id | Should be URL, unique if present |
| `validFrom` | valid_from | ISO 8601 timestamp |
| `validUntil` | valid_until | ISO 8601 timestamp |
| `credentialStatus` | Via status_entries table | BitstringStatusList recommended |
| `credentialSchema` | schema_id | Reference to schemas table |
| `proof` | Via proofs table | Can be embedded or separate |

### Status List Compliance (BitstringStatusList)

**Required Implementation (W3C Recommendation May 2025):**

1. **Minimum Size**: 131,072 bits (16KB uncompressed)
2. **Compression**: GZIP with multibase base64url encoding
3. **Indexing**: Left-most bit = index 0
4. **Privacy**: Random index assignment to prevent tracking
5. **Purposes**: "revocation", "suspension", "refresh", "message"

```sql
-- Status List Compliance Check
SELECT
    status_list_url,
    bitstring_size,
    CASE
        WHEN bitstring_size >= 131072 THEN 'COMPLIANT'
        ELSE 'NON-COMPLIANT'
    END as compliance_status
FROM credential_status_lists;
```

---

## BitstringStatusList Implementation

### Technical Architecture

The BitstringStatusList provides privacy-preserving credential status checking per W3C specification:

#### Storage Strategy

```sql
-- Status List Table Design
CREATE TABLE credential_status_lists (
    id UUID PRIMARY KEY,
    status_list_url TEXT UNIQUE NOT NULL,
    status_purpose TEXT NOT NULL, -- 'revocation' or 'suspension'
    bitstring_compressed BYTEA NOT NULL, -- GZIP compressed bitstring
    bitstring_size INTEGER DEFAULT 131072,
    issuer_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT valid_purpose CHECK (status_purpose IN ('revocation', 'suspension')),
    CONSTRAINT min_size CHECK (bitstring_size >= 131072)
);

-- Individual Status Entries
CREATE TABLE credential_status_entries (
    id UUID PRIMARY KEY,
    credential_id UUID NOT NULL,
    status_list_id UUID NOT NULL,
    status_list_index INTEGER NOT NULL,
    status_purpose TEXT NOT NULL,
    current_status BOOLEAN DEFAULT false, -- false=valid, true=revoked/suspended
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    UNIQUE (status_list_id, status_list_index),
    FOREIGN KEY (credential_id) REFERENCES verifiable_credentials(id),
    FOREIGN KEY (status_list_id) REFERENCES credential_status_lists(id)
);
```

#### Update Transaction Pattern

```sql
-- Atomic status update with bitstring modification
BEGIN TRANSACTION;

-- Update individual entry
UPDATE credential_status_entries
SET current_status = true, updated_at = NOW()
WHERE credential_id = $1 AND status_purpose = 'revocation';

-- Update compressed bitstring (application layer handles compression)
UPDATE credential_status_lists
SET bitstring_compressed = $2, updated_at = NOW()
WHERE id = (
    SELECT status_list_id
    FROM credential_status_entries
    WHERE credential_id = $1
);

COMMIT;
```

#### Privacy Considerations

1. **Random Index Assignment**: Prevents correlation attacks
2. **Batch Updates**: Multiple status changes in single transaction
3. **Compression**: >90% size reduction with GZIP
4. **No Individual Tracking**: Status checking doesn't reveal credential details

### Performance Optimization

```sql
-- Partitioning for large-scale deployments
CREATE TABLE credential_status_lists_partitioned (
    LIKE credential_status_lists INCLUDING ALL
) PARTITION BY HASH (issuer_id);

-- Create partitions (example for 16 partitions)
CREATE TABLE status_lists_p0 PARTITION OF credential_status_lists_partitioned
    FOR VALUES WITH (MODULUS 16, REMAINDER 0);
-- ... repeat for remainders 1-15

-- Index for fast status lookups
CREATE INDEX idx_status_entries_lookup
ON credential_status_entries (status_list_id, status_list_index);
```

---

## Performance Architecture

### Basic Indexing Strategy

The following indexes provide essential performance for W3C VC 2.1 compliant operations:

```sql
-- Essential Performance Indexes
CREATE INDEX CONCURRENTLY idx_credentials_issuer_created
ON verifiable_credentials(issuer_id, created_at DESC);

CREATE INDEX CONCURRENTLY idx_credentials_validity_check
ON verifiable_credentials(valid_from, valid_until)
WHERE valid_from IS NOT NULL OR valid_until IS NOT NULL;

CREATE INDEX CONCURRENTLY idx_holder_credentials_active
ON holder_credentials(holder_id, acquired_at DESC);

-- JSON-LD Specific Indexes for W3C Compliance
CREATE INDEX CONCURRENTLY idx_credentials_context_gin
ON verifiable_credentials USING GIN (context);

CREATE INDEX CONCURRENTLY idx_credentials_type_gin
ON verifiable_credentials USING GIN (type);
```

### Core Query Patterns

#### Credential Verification
```sql
-- Verify credential validity and status per W3C VC 2.1
SELECT
    vc.id,
    vc.valid_from,
    vc.valid_until,
    COALESCE(cse.current_status, false) as is_revoked
FROM verifiable_credentials vc
LEFT JOIN credential_status_entries cse ON vc.id = cse.credential_id
WHERE vc.credential_id = $1
    AND (vc.valid_from IS NULL OR vc.valid_from <= NOW())
    AND (vc.valid_until IS NULL OR vc.valid_until >= NOW());
```

#### Status List Lookup
```sql
-- BitstringStatusList compliance check
SELECT
    csl.status_list_url,
    csl.bitstring_compressed,
    cse.status_list_index,
    cse.current_status
FROM credential_status_entries cse
JOIN credential_status_lists csl ON cse.status_list_id = csl.id
WHERE cse.credential_id = $1;
```


---

## Implementation Examples

### Basic Credential Operations

#### Simple Credential Verification
```sql
-- Verify a credential meets W3C VC 2.1 requirements
WITH credential_check AS (
    SELECT
        vc.id,
        vc.credential_id,
        -- Check required fields per W3C VC 2.1 Section 4.1
        CASE WHEN jsonb_array_length(vc.context) > 0 THEN true ELSE false END as has_context,
        CASE WHEN vc.type ? 'VerifiableCredential' THEN true ELSE false END as has_vc_type,
        CASE WHEN vc.issuer_id IS NOT NULL THEN true ELSE false END as has_issuer,
        CASE WHEN vc.credential_subject IS NOT NULL THEN true ELSE false END as has_subject,
        -- Check validity period
        CASE WHEN vc.valid_from IS NULL OR vc.valid_from <= NOW() THEN true ELSE false END as valid_from_ok,
        CASE WHEN vc.valid_until IS NULL OR vc.valid_until >= NOW() THEN true ELSE false END as valid_until_ok,
        -- Check status
        COALESCE(cse.current_status, false) as is_revoked
    FROM verifiable_credentials vc
    LEFT JOIN credential_status_entries cse ON vc.id = cse.credential_id
    WHERE vc.credential_id = $1
)
SELECT
    *,
    (has_context AND has_vc_type AND has_issuer AND has_subject
     AND valid_from_ok AND valid_until_ok AND NOT is_revoked) as is_valid
FROM credential_check;
```

#### Basic Status Update
```sql
-- Update credential status (revocation)
BEGIN TRANSACTION;

-- Mark credential as revoked
UPDATE credential_status_entries
SET
    current_status = true,
    updated_at = NOW()
WHERE credential_id = (SELECT id FROM verifiable_credentials WHERE credential_id = $1)
  AND status_purpose = 'revocation';

-- Update the bitstring (application handles compression)
UPDATE credential_status_lists
SET
    bitstring_compressed = $2,
    updated_at = NOW()
WHERE id = (
    SELECT csl.id
    FROM credential_status_lists csl
    JOIN credential_status_entries cse ON csl.id = cse.status_list_id
    JOIN verifiable_credentials vc ON cse.credential_id = vc.id
    WHERE vc.credential_id = $1
);

COMMIT;
```

### Database Maintenance

```sql
-- Basic cleanup for expired presentations
CREATE OR REPLACE FUNCTION cleanup_expired_presentations()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM verifiable_presentations
    WHERE expires_at < NOW() - INTERVAL '1 day';

    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;
```

---

## Compliance Checklist

### W3C VC 2.1 Core Requirements

**Based on W3C Verifiable Credentials Data Model 2.1 Specification**

- [ ] **Required Fields (Section 4.1)**
  - [ ] `@context` property: Array with at least base VC context
  - [ ] `type` property: Array including "VerifiableCredential"
  - [ ] `issuer` property: Valid DID or URL referencing issuer
  - [ ] `credentialSubject` property: Object containing claims

- [ ] **Optional Fields Implementation**
  - [ ] `id` property: URI when present, unique constraint
  - [ ] `validFrom` property: RFC3339 datetime format
  - [ ] `validUntil` property: RFC3339 datetime format
  - [ ] `name` and `description`: Human-readable strings

- [ ] **BitstringStatusList Compliance**
  - [ ] Minimum size: 131,072 bits (16KB uncompressed)
  - [ ] GZIP compression with base64url encoding
  - [ ] Status purposes: "revocation", "suspension"
  - [ ] Random index assignment for privacy

- [ ] **Database Schema Compliance**
  - [ ] All W3C required fields mapped to database columns
  - [ ] JSON-LD context and type arrays properly stored
  - [ ] Foreign key relationships maintain referential integrity
  - [ ] Constraint checks enforce W3C requirements

- [ ] **Proof Support (Section 4.12)**
  - [ ] Embedded proofs stored in proofs table
  - [ ] Raw proof data preserved as JSONB
  - [ ] Support for multiple cryptographic suites

### Essential Performance Requirements

- [ ] **Indexing Strategy**
  - [ ] Issuer and subject lookups optimized
  - [ ] Validity date range queries indexed
  - [ ] JSON-LD context and type searches (GIN indexes)
  - [ ] Status list lookups by index

- [ ] **Basic Maintenance**
  - [ ] Expired presentation cleanup function
  - [ ] Status list compression monitoring

---

## Conclusion

This streamlined database design provides the essential foundation for W3C Verifiable Credentials 2.1 compliance. The design focuses on:

1. **Core W3C VC 2.1 Compliance**: Strict implementation of required specification elements
2. **Essential Data Model**: Core entities and relationships for credential lifecycle
3. **BitstringStatusList Support**: Privacy-preserving status checking mechanism
4. **Basic Performance**: Essential indexing for common operations

### Implementation Steps

1. **Deploy Core Schema**: Use the PostgreSQL schema provided
2. **Implement Status Lists**: Set up BitstringStatusList tables and functions
3. **Add Essential Indexes**: Create the basic performance indexes
4. **Compliance Validation**: Verify all W3C VC 2.1 requirements are met

### W3C Specification References

- **Primary**: [W3C Verifiable Credentials Data Model 2.1](https://w3c.github.io/vc-data-model/)
- **Status Lists**: [BitstringStatusList Specification](https://w3c.github.io/vc-status-list-2021/)

---

**Document Status**: Core Implementation Ready
**Target**: Minimum Viable W3C VC 2.1 Compliant Database
**Estimated Implementation**: 2-4 weeks