;; title: evidence-item
;; version: 1.0.0
;; summary: Digital Evidence NFT Registry
;; description: NFT-based registry for digital forensic evidence with immutable metadata and custody tracking

;; ===== CONSTANTS =====

;; Error codes
(define-constant ERR-UNAUTHORIZED (err u100))
(define-constant ERR-INVALID-EVIDENCE-ID (err u200))
(define-constant ERR-EVIDENCE-NOT-FOUND (err u201))
(define-constant ERR-INVALID-STATUS (err u202))
(define-constant ERR-EVIDENCE-ALREADY-EXISTS (err u300))
(define-constant ERR-INVALID-OPERATION (err u301))

;; Valid evidence status constants
(define-constant STATUS-CHECKEDIN "checkedin")
(define-constant STATUS-CHECKEDOUT "checkedout")
(define-constant STATUS-REMOVED "removed")

;; Contract owner set at deployment
(define-constant CONTRACT-OWNER tx-sender)

;; ===== TOKEN DEFINITIONS =====

;; Define the evidence NFT
;; Each evidence item is uniquely identified and contains immutable metadata
(define-non-fungible-token evidence uint)

;; ===== DATA STRUCTURES =====

;; Counter for generating unique evidence IDs
(define-data-var next-evidence-id uint u1)

;; Map to store evidence metadata: evidence-id -> evidence-info
;; Contains: hash, description, location, custodian, status, case-id, timestamp
(define-map evidence-metadata uint {
  hash: (string-ascii 64),
  description: (string-ascii 256),
  location: (string-ascii 64),
  custodian: principal,
  status: (string-ascii 16),
  case-id: uint,
  timestamp: uint
})

;; ===== PRIVATE FUNCTIONS =====

;; Validates that a status string is one of the allowed statuses
;; @param status: The status string to validate
;; @returns: true if valid, false otherwise
(define-private (is-valid-status (status (string-ascii 16)))
  (or
    (is-eq status STATUS-CHECKEDIN)
    (or
      (is-eq status STATUS-CHECKEDOUT)
      (is-eq status STATUS-REMOVED)
    )
  )
)

;; Checks if the caller is the contract owner/admin
;; @returns: true if caller is admin, false otherwise
(define-private (is-admin)
  (is-eq contract-caller CONTRACT-OWNER)
)

;; ===== PUBLIC FUNCTIONS =====

;; Registers a new evidence item as an NFT
;; @param hash: Cryptographic hash of the evidence
;; @param description: Description of the evidence
;; @param location: Acquisition location
;; @param case-id: Parent case ID
;; @returns: (response uint uint) - the new evidence ID or error code
(define-public (register-evidence (hash (string-ascii 64)) (description (string-ascii 256)) (location (string-ascii 64)) (case-id uint))
  (let (
    (new-evidence-id (var-get next-evidence-id))
    (current-timestamp stacks-block-height)
  )
    ;; Mint the NFT
    (try! (nft-mint? evidence new-evidence-id tx-sender))

    ;; Store metadata
    (map-set evidence-metadata new-evidence-id {
      hash: hash,
      description: description,
      location: location,
      custodian: tx-sender,
      status: STATUS-CHECKEDIN,
      case-id: case-id,
      timestamp: current-timestamp
    })

    ;; Increment evidence ID counter
    (var-set next-evidence-id (+ new-evidence-id u1))

    ;; Emit event for audit trail
    (print {
      event: "evidence-registered",
      evidence-id: new-evidence-id,
      hash: hash,
      description: description,
      location: location,
      case-id: case-id,
      custodian: tx-sender,
      timestamp: current-timestamp
    })

    (ok new-evidence-id)
  )
)

;; Updates the status of evidence
;; @param evidence-id: The ID of the evidence
;; @param new-status: The new status
;; @returns: (response bool uint) - success or error code
(define-public (update-evidence-status (evidence-id uint) (new-status (string-ascii 16)))
  (let (
    (metadata (unwrap! (map-get? evidence-metadata evidence-id) ERR-EVIDENCE-NOT-FOUND))
    (current-timestamp stacks-block-height)
  )
    ;; Validate new status
    (asserts! (is-valid-status new-status) ERR-INVALID-STATUS)

    ;; Update metadata
    (map-set evidence-metadata evidence-id (merge metadata { status: new-status }))

    ;; Emit event for audit trail
    (print {
      event: "evidence-status-updated",
      evidence-id: evidence-id,
      old-status: (get status metadata),
      new-status: new-status,
      updated-by: tx-sender,
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; Updates the custodian of evidence
;; @param evidence-id: The ID of the evidence
;; @param new-custodian: The new custodian principal
;; @returns: (response bool uint) - success or error code
(define-public (update-evidence-custodian (evidence-id uint) (new-custodian principal))
  (let (
    (metadata (unwrap! (map-get? evidence-metadata evidence-id) ERR-EVIDENCE-NOT-FOUND))
    (current-owner (unwrap! (nft-get-owner? evidence evidence-id) ERR-EVIDENCE-NOT-FOUND))
    (current-timestamp stacks-block-height)
  )
    ;; Transfer NFT to new custodian
    (try! (nft-transfer? evidence evidence-id current-owner new-custodian))

    ;; Update metadata
    (map-set evidence-metadata evidence-id (merge metadata { custodian: new-custodian }))

    ;; Emit event for audit trail
    (print {
      event: "evidence-custodian-updated",
      evidence-id: evidence-id,
      old-custodian: (get custodian metadata),
      new-custodian: new-custodian,
      updated-by: tx-sender,
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Gets the metadata for a specific evidence item
;; @param evidence-id: The ID of the evidence
;; @returns: (response metadata uint) - the evidence metadata or error
(define-read-only (get-evidence-metadata (evidence-id uint))
  (match (map-get? evidence-metadata evidence-id)
    metadata (ok metadata)
    ERR-EVIDENCE-NOT-FOUND
  )
)

;; Gets the current owner of an evidence NFT
;; @param evidence-id: The ID of the evidence
;; @returns: (response principal uint) - the owner principal or error
(define-read-only (get-evidence-owner (evidence-id uint))
  (match (nft-get-owner? evidence evidence-id)
    owner (ok owner)
    ERR-EVIDENCE-NOT-FOUND
  )
)

;; Gets the status of evidence
;; @param evidence-id: The ID of the evidence
;; @returns: (response (string-ascii 16) uint) - the evidence status or error
(define-read-only (get-evidence-status (evidence-id uint))
  (match (map-get? evidence-metadata evidence-id)
    metadata (ok (get status metadata))
    ERR-EVIDENCE-NOT-FOUND
  )
)

;; Gets the hash of evidence
;; @param evidence-id: The ID of the evidence
;; @returns: (response (string-ascii 64) uint) - the evidence hash or error
(define-read-only (get-evidence-hash (evidence-id uint))
  (match (map-get? evidence-metadata evidence-id)
    metadata (ok (get hash metadata))
    ERR-EVIDENCE-NOT-FOUND
  )
)

;; Gets the next evidence ID to be assigned
;; @returns: (response uint uint) - the next evidence ID
(define-read-only (get-next-evidence-id)
  (ok (var-get next-evidence-id))
)

