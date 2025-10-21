

# Verifiable Chain of Custody for Digital Forensic Evidence

## Overview

This product ensures the integrity, transparency, and verifiability of digital forensic evidence from acquisition to court presentation using tamper-proof blockchain records. Each stage of evidence handling is cryptographically logged, with modular smart contracts on the Stacks blockchain. Stacks JS powers the user-facing application and admin interfaces for contract interaction.

***

## 1. CaseRegistry Contract

### Purpose

Manages creation and lifecycle tracking of forensic cases. Handles investigator assignment and status audit for each case.

### Data Structure

```clarity
(define-data-var cases (map principal (tuple 
  (case-id uint) 
  (status (string-utf8 32)) 
  (investigator principal)
  (evidence-list (list 100 uint))
  (creation-timestamp uint)
)))
```

- `case-id`: Unique identifier for each case
- `status`: Current case state (e.g. pending, in-progress, closed)
- `investigator`: Principal responsible for the case
- `evidence-list`: List of evidence item IDs under the case
- `creation-timestamp`: Case creation time


### Justification

All digital forensic operations must be mapped to an auditable case record, isolating each investigation and assigning accountability.[^2][^3]

***

## 2. EvidenceItem Contract

### Purpose

Registers and tracks digital evidence metadata (hash, description, acquisition location, custodian, timestamp) and links them to cases.

### Data Structure

```clarity
(define-non-fungible-token evidence
  uint
  (tuple
    (hash (string-utf8 64))
    (description (string-utf8 256))
    (location (string-utf8 64))
    (custodian principal)
    (status (string-utf8 16))
    (case-id uint)
    (timestamp uint)
  )
)
```

- `hash`: Cryptographic identifier (hash) of the evidence
- `description`: Description of the evidence
- `location`: Acquisition location
- `custodian`: Current holder (principal)
- `status`: CHECKEDIN / CHECKEDOUT / REMOVED
- `case-id`: Parent case
- `timestamp`: Time of registration


### Justification

A NFT-based registry guarantees each evidence item is unique, immutable, and cryptographically signed, supporting audit compliance and legal admissibility.[^4][^5]

***

## 3. ChainOfCustody Contract

### Purpose

Implements evidence transfer actions (check-in, check-out, transfer, removal) and records each transaction in an immutable chain for traceability.

### Data Structure

```clarity
(define-map custody-history
  uint
  (list 100 (tuple
    (action (string-utf8 16)) ; e.g. 'CheckIn', 'CheckOut', 'Transfer'
    (from principal)
    (to principal)
    (timestamp uint)
    (reason (string-utf8 64))
  ))
)
```

- Links to `evidence-id` from EvidenceItem
- History is a list of all actions performed for a piece of evidence


### Justification

Court-viable chain of custody must be tamper-proof and chronologically complete, allowing all stakeholders to confirm when and why evidence was accessed or handled.

***

## 4. RoleAccessControl Contract

### Purpose

Manages RBAC (role-based access control) for investigators, technicians, and legal roles. Controls smart contract permissions for evidence actions.

### Data Structure

```clarity
(define-map roles
  principal
  (string-utf8 16) ; e.g. 'investigator', 'forensic', 'legal', 'admin'
)
```


### Justification

Access control is central to chain-of-custody integrity, preventing unauthorized evidence handling and enabling privilege segmentation between agencies and users.
***

## 5. CaseTransfer Contract

### Purpose

Facilitates secure transfer of cases and evidence between custodians or agencies. Audits cross-jurisdictional or cross-role handover events.

### Data Structure

```clarity
(define-map transfers
  (tuple (case-id uint) (from principal) (to principal))
  (tuple (timestamp uint) (reason (string-utf8 128)))
)
```


### Justification

Modern investigations sometimes require evidence and case transfer across jurisdictions or agencies; transparency and immutable records of transfers are vital.

***

# Deployment Order and Importance

| Order | Contract Name | Importance Reasoning |
| :-- | :-- | :-- |
| 1 | RoleAccessControl | Security and access restrictions are foundational |
| 2 | CaseRegistry | All operations must begin with a known case |
| 3 | EvidenceItem | Evidence must be uniquely identified and linked |
| 4 | ChainOfCustody | Tracks every action for audit and court |
| 5 | CaseTransfer | Supports inter-agency/jurisdiction handover |


***

## Technical Features and Justifications

- **Clarity Smart Contracts**: Chosen for security, transparency, and no re-entrancy, preventing typical blockchain exploits.
- **Modular Contracts**: Each domain (case, evidence, custody, roles, transfer) has a dedicated contract with no cross-dependencies except via IDs and principal references, maximizing maintainability and upgradability.
- **Stacks JS Integration**: Frontend library to interact with Clarity contracts, supporting authentication, contract calls, and data fetch for admin/investigator UIs.
- **Audit Trails**: All evidence and case events are timestamped and immutable, forming a legally admissible trail for court.
- **Privacy and Traceability**: RBAC ensures only authorized personnel can execute actions, with every handler recorded.

***

## Sample .md Table for Evidence Lifecycle Example

| Evidence ID | Case ID | Description | Current Custodian | Status | Last Action | Timestamp |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| 1001 | 501-A | Encrypted laptop | STX1N4...23 | CHECKEDIN | Added to case | 2025-10-19  |
| 1001 | 501-A | Encrypted laptop | STX7K9...89 | CHECKEDOUT | Handed for exam | 2025-10-20 |


***

# References

All requirements, rationale, and best practices were extracted from recent forensic chain-of-custody and blockchain research, Clarity documentation, and cross-jurisdictional case handling papers.