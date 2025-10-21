;; title: case-registry
;; version: 1.0.0
;; summary: Forensic Case Registry and Lifecycle Management
;; description: Manages creation and lifecycle tracking of forensic cases with investigator assignment and status audit

;; ===== CONSTANTS =====

;; Error codes (100-199: Authorization errors, 200-299: Validation errors, 300-399: Business logic errors)
(define-constant ERR-UNAUTHORIZED (err u100))
(define-constant ERR-INVALID-CASE-ID (err u200))
(define-constant ERR-CASE-NOT-FOUND (err u201))
(define-constant ERR-INVALID-STATUS (err u202))
(define-constant ERR-INVALID-INVESTIGATOR (err u203))
(define-constant ERR-CASE-ALREADY-EXISTS (err u300))
(define-constant ERR-INVALID-OPERATION (err u301))

;; Valid case status constants
(define-constant STATUS-PENDING "pending")
(define-constant STATUS-IN-PROGRESS "in-progress")
(define-constant STATUS-CLOSED "closed")

;; Contract owner set at deployment
(define-constant CONTRACT-OWNER tx-sender)

;; ===== DATA STRUCTURES =====

;; Counter for generating unique case IDs
(define-data-var next-case-id uint u1)

;; Map to store case data: case-id -> case-info
;; Each case contains: case-id, status, investigator, evidence-list, creation-timestamp
(define-map cases uint {
  case-id: uint,
  status: (string-ascii 32),
  investigator: principal,
  evidence-list: (list 100 uint),
  creation-timestamp: uint
})

;; Map to track case ownership: case-id -> owner-principal
(define-map case-owners uint principal)

;; ===== PRIVATE FUNCTIONS =====

;; Validates that a status string is one of the allowed statuses
;; @param status: The status string to validate
;; @returns: true if valid, false otherwise
(define-private (is-valid-status (status (string-ascii 32)))
  (or
    (is-eq status STATUS-PENDING)
    (or
      (is-eq status STATUS-IN-PROGRESS)
      (is-eq status STATUS-CLOSED)
    )
  )
)

;; Checks if the caller is the contract owner/admin
;; @returns: true if caller is admin, false otherwise
(define-private (is-admin)
  (is-eq contract-caller CONTRACT-OWNER)
)

;; ===== PUBLIC FUNCTIONS =====

;; Creates a new forensic case
;; @param investigator: The principal responsible for the case
;; @returns: (response uint uint) - the new case ID or error code
(define-public (create-case (investigator principal))
  (let (
    (new-case-id (var-get next-case-id))
    (current-timestamp stacks-block-height)
  )
    ;; Validate investigator is not null
    (asserts! (not (is-eq investigator tx-sender)) ERR-INVALID-INVESTIGATOR)

    ;; Create the case
    (map-set cases new-case-id {
      case-id: new-case-id,
      status: STATUS-PENDING,
      investigator: investigator,
      evidence-list: (list),
      creation-timestamp: current-timestamp
    })

    ;; Track case ownership
    (map-set case-owners new-case-id tx-sender)

    ;; Increment case ID counter
    (var-set next-case-id (+ new-case-id u1))

    ;; Emit event for audit trail
    (print {
      event: "case-created",
      case-id: new-case-id,
      investigator: investigator,
      created-by: tx-sender,
      status: STATUS-PENDING,
      timestamp: current-timestamp
    })

    (ok new-case-id)
  )
)

;; Updates the status of a case
;; @param case-id: The ID of the case to update
;; @param new-status: The new status for the case
;; @returns: (response bool uint) - success or error code
(define-public (update-case-status (case-id uint) (new-status (string-ascii 32)))
  (let (
    (case-data (unwrap! (map-get? cases case-id) ERR-CASE-NOT-FOUND))
    (current-timestamp stacks-block-height)
  )
    ;; Validate new status
    (asserts! (is-valid-status new-status) ERR-INVALID-STATUS)

    ;; Update the case status
    (map-set cases case-id (merge case-data { status: new-status }))

    ;; Emit event for audit trail
    (print {
      event: "case-status-updated",
      case-id: case-id,
      old-status: (get status case-data),
      new-status: new-status,
      updated-by: tx-sender,
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; Adds evidence to a case
;; @param case-id: The ID of the case
;; @param evidence-id: The ID of the evidence to add
;; @returns: (response bool uint) - success or error code
(define-public (add-evidence-to-case (case-id uint) (evidence-id uint))
  (let (
    (case-data (unwrap! (map-get? cases case-id) ERR-CASE-NOT-FOUND))
    (current-evidence-list (get evidence-list case-data))
    (current-timestamp stacks-block-height)
  )
    ;; Add evidence to the list
    (map-set cases case-id (merge case-data {
      evidence-list: (unwrap! (as-max-len? (append current-evidence-list evidence-id) u100) ERR-INVALID-OPERATION)
    }))

    ;; Emit event for audit trail
    (print {
      event: "evidence-added-to-case",
      case-id: case-id,
      evidence-id: evidence-id,
      added-by: tx-sender,
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Gets the case data for a specific case ID
;; @param case-id: The ID of the case to retrieve
;; @returns: (response case-data uint) - the case data or error
(define-read-only (get-case (case-id uint))
  (match (map-get? cases case-id)
    case-data (ok case-data)
    ERR-CASE-NOT-FOUND
  )
)

;; Gets the current case ID counter
;; @returns: (response uint uint) - the next case ID to be assigned
(define-read-only (get-next-case-id)
  (ok (var-get next-case-id))
)

;; Gets the status of a specific case
;; @param case-id: The ID of the case
;; @returns: (response (string-ascii 32) uint) - the case status or error
(define-read-only (get-case-status (case-id uint))
  (match (map-get? cases case-id)
    case-data (ok (get status case-data))
    ERR-CASE-NOT-FOUND
  )
)

;; Gets the investigator assigned to a case
;; @param case-id: The ID of the case
;; @returns: (response principal uint) - the investigator principal or error
(define-read-only (get-case-investigator (case-id uint))
  (match (map-get? cases case-id)
    case-data (ok (get investigator case-data))
    ERR-CASE-NOT-FOUND
  )
)

;; Gets the evidence list for a case
;; @param case-id: The ID of the case
;; @returns: (response (list 100 uint) uint) - the evidence list or error
(define-read-only (get-case-evidence-list (case-id uint))
  (match (map-get? cases case-id)
    case-data (ok (get evidence-list case-data))
    ERR-CASE-NOT-FOUND
  )
)

;; Gets the creation timestamp of a case
;; @param case-id: The ID of the case
;; @returns: (response uint uint) - the creation timestamp or error
(define-read-only (get-case-creation-timestamp (case-id uint))
  (match (map-get? cases case-id)
    case-data (ok (get creation-timestamp case-data))
    ERR-CASE-NOT-FOUND
  )
)

