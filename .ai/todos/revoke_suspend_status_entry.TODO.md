# TODO: Implement Credential Revocation & Suspension System

**Date Created:** 2025-10-08
**Status:** Pending Implementation
**Priority:** High
**Related Files:**
- `src/app/verifiable-credentials/actions.ts`
- `src/db/schema/credential-status-entries.ts`
- `src/db/schema/credential-status-lists.ts`

---

## Issue

We currently have the ability to **create** credentials with status entries (revocation + suspension) and **read** their status, but we **cannot actually revoke or suspend credentials**.

### Current State ✅

1. ✅ Create credentials with two status entries (revocation + suspension)
2. ✅ Initialize both entries with `currentStatus: false` (bit value = 0)
3. ✅ Code to check/read bit values from the compressed bitstring

### Missing Functionality ❌

1. ❌ Update database `currentStatus` field (false → true)
2. ❌ Update the actual compressed bitstring (flip bit from 0 → 1)
3. ❌ Server actions for revoke/suspend/unsuspend operations
4. ❌ UI components for admin credential management

### Why Both Are Required

To revoke or suspend a credential, we need to update **BOTH**:

1. **Database field** (`credential_status_entries.currentStatus`)
2. **Bitstring** (`credential_status_lists.bitstringCompressed`)

They must stay synchronized because:
- Database field = our internal tracking
- Bitstring = what verifiers download and check (W3C spec requirement)

---

## The Problem in Detail

### What Happens When We Revoke a Credential?

According to W3C Bitstring Status List specification:

1. Find the credential's status entry for "revocation"
2. Get the `statusListIndex` (e.g., 37347)
3. Update the bit at that index from `0` → `1` in the bitstring
4. Verifiers will then see bit = 1 and know credential is revoked

### Current Gap

We can **find** the status entry and **calculate** where the bit is, but we have no code to:
- Decompress the bitstring
- Modify the specific bit
- Recompress the bitstring
- Save it back to the database
- Keep the database `currentStatus` field in sync

---

## Solution Outline

### 1. Bit Manipulation Utilities

Create low-level functions to work with bits:

```typescript
/**
 * Get the value of a bit at a specific index
 * @param bitstring - Decompressed bitstring buffer
 * @param index - Bit position to check
 * @returns 0 or 1
 */
function getBitValue(bitstring: Buffer, index: number): 0 | 1

/**
 * Set the value of a bit at a specific index
 * @param bitstring - Decompressed bitstring buffer
 * @param index - Bit position to set
 * @param value - 0 or 1
 */
function setBitValue(bitstring: Buffer, index: number, value: 0 | 1): void
```

**Implementation notes:**
- Use W3C left-most-first bit ordering
- Formula: `byteIndex = Math.floor(index / 8)`, `bitPosition = index % 8`
- Extract: `(byte >> (7 - bitPosition)) & 1`
- Set to 1: `byte |= (1 << (7 - bitPosition))`
- Set to 0: `byte &= ~(1 << (7 - bitPosition))`

### 2. Bitstring Update Function

Create a function to update the compressed bitstring in the database:

```typescript
/**
 * Updates a bit in the compressed bitstring and saves to database
 * @param statusListId - UUID of the status list
 * @param statusListIndex - Bit position to update
 * @param newValue - 0 or 1
 */
async function updateBitstring(
  statusListId: string,
  statusListIndex: number,
  newValue: 0 | 1
): Promise<void>
```

**Steps:**
1. Fetch `credential_status_lists` record by ID
2. Convert hex string to Buffer: `Buffer.from(bitstringCompressed, 'hex')`
3. Decompress: `gunzipSync(compressedBuffer)`
4. Update bit: `setBitValue(bitstring, statusListIndex, newValue)`
5. Recompress: `gzipSync(bitstring)`
6. Convert to hex: `compressed.toString('hex')`
7. Update database with new compressed bitstring
8. Update `updatedAt` timestamp

### 3. High-Level Status Management

Create business logic functions:

```typescript
/**
 * Revokes a credential (irreversible per W3C spec)
 * Sets revocation status entry to true and bit to 1
 */
async function revokeCredential(credentialId: string): Promise<void>

/**
 * Suspends a credential (reversible per W3C spec)
 * Sets suspension status entry to true and bit to 1
 */
async function suspendCredential(credentialId: string): Promise<void>

/**
 * Unsuspends a credential (allowed per W3C spec)
 * Sets suspension status entry back to false and bit to 0
 */
async function unsuspendCredential(credentialId: string): Promise<void>

/**
 * Checks if a credential is currently valid
 * Returns true if both revocation and suspension bits are 0
 */
async function checkCredentialStatus(credentialId: string): Promise<{
  isValid: boolean;
  isRevoked: boolean;
  isSuspended: boolean;
}>
```

**Implementation notes:**
- Use database transactions to ensure atomicity
- Update both `currentStatus` field AND bitstring
- Add validation (e.g., can't un-revoke, must check if already in desired state)
- Log all status changes for audit trail

### 4. Server Actions

Create server actions file: `src/app/credentials/status-actions.ts`

```typescript
"use server";

export async function revokeCredentialAction(credentialId: string)
export async function suspendCredentialAction(credentialId: string)
export async function unsuspendCredentialAction(credentialId: string)
export async function getCredentialStatusAction(credentialId: string)
```

**Features:**
- Validation and error handling
- Revalidate paths after updates
- Return success/error responses
- Add authorization checks (admin only)

### 5. Optional UI Components

Admin interface for credential management:

**Credential List Page:**
- Display credential status (Valid, Revoked, Suspended)
- Color-coded status badges
- Filter by status

**Credential Detail Page:**
- Show current status
- "Revoke" button (with confirmation dialog - irreversible!)
- "Suspend" button
- "Unsuspend" button (only if suspended)
- Disable revoke button if already revoked

---

## Implementation Checklist

### Phase 1: Core Functionality
- [ ] Create `src/lib/bitstring.ts` with bit manipulation utilities
- [ ] Implement `getBitValue()`
- [ ] Implement `setBitValue()`
- [ ] Add tests for bit manipulation (verify correct bit ordering)

### Phase 2: Database Updates
- [ ] Implement `updateBitstring()` function
- [ ] Test compression/decompression cycle
- [ ] Verify database updates work correctly
- [ ] Add transaction support for atomicity

### Phase 3: Business Logic
- [ ] Implement `revokeCredential()`
- [ ] Implement `suspendCredential()`
- [ ] Implement `unsuspendCredential()`
- [ ] Implement `checkCredentialStatus()`
- [ ] Add validation (prevent un-revoke, check current state)
- [ ] Add audit logging

### Phase 4: Server Actions
- [ ] Create `src/app/credentials/status-actions.ts`
- [ ] Implement all server action wrappers
- [ ] Add authorization checks
- [ ] Add error handling and user feedback

### Phase 5: UI (Optional)
- [ ] Add status badge component
- [ ] Create admin credential management page
- [ ] Add revoke/suspend/unsuspend buttons
- [ ] Implement confirmation dialogs
- [ ] Add status filter functionality

---

## W3C Specification Requirements

### Revocation (Section 4.2)
> "The `revocation` status purpose is used to cancel the validity of a verifiable credential. This status is **not reversible**."

**Implications:**
- Once revocation bit = 1, it must stay 1 forever
- No "un-revoke" function allowed
- UI should show clear warning that revocation is permanent

### Suspension (Section 4.2)
> "The `suspension` status purpose is used to temporarily prevent the acceptance of a verifiable credential. This status is **reversible**."

**Implications:**
- Suspension bit can toggle: 0 → 1 → 0
- "Unsuspend" function is allowed
- Used for temporary holds, pending verification, etc.

### Bit Semantics (Section 3.2)
> "If status is 0, set valid to true. If status is 1, set valid to false."

**Implications:**
- Bit 0 = credential valid (with respect to this purpose)
- Bit 1 = credential invalid (revoked or suspended)
- Multiple status entries: ALL must be 0 for credential to be valid

---

## Example Usage

### Revoke a Credential

```typescript
// Admin action
await revokeCredentialAction("credential-uuid-123");

// What happens:
// 1. Find revocation status entry for this credential
// 2. Update database: currentStatus = false → true
// 3. Update bitstring: bit at statusListIndex = 0 → 1
// 4. Both updates in atomic transaction
// 5. Result: Credential is now permanently revoked
```

### Suspend a Credential

```typescript
// Admin action
await suspendCredentialAction("credential-uuid-123");

// What happens:
// 1. Find suspension status entry for this credential
// 2. Update database: currentStatus = false → true
// 3. Update bitstring: bit at statusListIndex = 0 → 1
// 4. Result: Credential is temporarily suspended
```

### Unsuspend a Credential

```typescript
// Admin action
await unsuspendCredentialAction("credential-uuid-123");

// What happens:
// 1. Find suspension status entry for this credential
// 2. Update database: currentStatus = true → false
// 3. Update bitstring: bit at statusListIndex = 1 → 0
// 4. Result: Credential is valid again
```

### Check Credential Status

```typescript
const status = await getCredentialStatusAction("credential-uuid-123");

// Returns:
// {
//   isValid: false,
//   isRevoked: false,
//   isSuspended: true
// }
```

---

## Related Documentation

- W3C Bitstring Status List v1.0: https://www.w3.org/TR/vc-bitstring-status-list/
- Data flow document: `/Users/kevinpruett/code/cnsmr/data-flow.md` (Step 9)
- Database schema: `src/db/schema/credential-status-entries.ts`
- Current implementation: `src/app/verifiable-credentials/actions.ts`

---

## Notes

- This feature is essential for Step #9 completion in the data flow
- Currently we can only CREATE status entries, not UPDATE them
- Both database and bitstring must be updated atomically
- Revocation is permanent, suspension is temporary (per W3C spec)
- This unblocks the full credential lifecycle management
