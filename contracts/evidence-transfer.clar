;; title: evidence-transfer
;; version: 1.0.0
;; summary: Case and Evidence Transfer Management
;; description: Facilitates secure transfer of cases and evidence between custodians or agencies with audit trails

;; ===== CONSTANTS =====

;; Error codes
(define-constant ERR-UNAUTHORIZED (err u100))
(define-constant ERR-INVALID-CASE-ID (err u200))
(define-constant ERR-CASE-NOT-FOUND (err u201))
(define-constant ERR-INVALID-TRANSFER (err u202))
(define-constant ERR-TRANSFER-NOT-FOUND (err u203))
(define-constant ERR-INVALID-OPERATION (err u301))

;; Contract owner set at deployment
(define-constant CONTRACT-OWNER tx-sender)

;; ===== DATA STRUCTURES =====

;; Map to store case transfers: (case-id, from, to) -> transfer-info
;; Contains: timestamp, reason
(define-map case-transfers {
  case-id: uint,
  from: principal,
  to: principal
} {
  timestamp: uint,
  reason: (string-ascii 128)
})

;; Map to track transfer history: case-id -> list of transfer records
(define-map transfer-history uint (list 50 {
  from: principal,
  to: principal,
  timestamp: uint,
  reason: (string-ascii 128)
}))

;; ===== PUBLIC FUNCTIONS =====

;; Initiates a case transfer between custodians
;; @param case-id: The ID of the case to transfer
;; @param to-principal: The principal receiving the case
;; @param reason: Reason for the transfer
;; @returns: (response bool uint) - success or error code
(define-public (initiate-case-transfer (case-id uint) (to-principal principal) (reason (string-ascii 128)))
  (let (
    (current-timestamp stacks-block-height)
    (transfer-key { case-id: case-id, from: tx-sender, to: to-principal })
  )
    ;; Validate transfer doesn't already exist
    (asserts! (is-none (map-get? case-transfers transfer-key)) ERR-INVALID-TRANSFER)

    ;; Record the transfer
    (map-set case-transfers transfer-key {
      timestamp: current-timestamp,
      reason: reason
    })

    ;; Add to transfer history
    (let (
      (current-history (default-to (list) (map-get? transfer-history case-id)))
      (new-transfer {
        from: tx-sender,
        to: to-principal,
        timestamp: current-timestamp,
        reason: reason
      })
    )
      (map-set transfer-history case-id
        (unwrap! (as-max-len? (append current-history new-transfer) u50) ERR-INVALID-OPERATION)
      )
    )

    ;; Emit event for audit trail
    (print {
      event: "case-transfer-initiated",
      case-id: case-id,
      from: tx-sender,
      to: to-principal,
      reason: reason,
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; Completes a case transfer (acceptance by receiving party)
;; @param case-id: The ID of the case being transferred
;; @param from-principal: The principal transferring the case
;; @returns: (response bool uint) - success or error code
(define-public (complete-case-transfer (case-id uint) (from-principal principal))
  (let (
    (transfer-key { case-id: case-id, from: from-principal, to: tx-sender })
    (transfer-data (unwrap! (map-get? case-transfers transfer-key) ERR-TRANSFER-NOT-FOUND))
    (current-timestamp stacks-block-height)
  )
    ;; Emit event for audit trail
    (print {
      event: "case-transfer-completed",
      case-id: case-id,
      from: from-principal,
      to: tx-sender,
      reason: (get reason transfer-data),
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; Cancels a pending case transfer
;; @param case-id: The ID of the case
;; @param to-principal: The principal who was to receive the case
;; @returns: (response bool uint) - success or error code
(define-public (cancel-case-transfer (case-id uint) (to-principal principal))
  (let (
    (transfer-key { case-id: case-id, from: tx-sender, to: to-principal })
    (current-timestamp stacks-block-height)
  )
    ;; Verify transfer exists
    (asserts! (is-some (map-get? case-transfers transfer-key)) ERR-TRANSFER-NOT-FOUND)

    ;; Delete the transfer
    (map-delete case-transfers transfer-key)

    ;; Emit event for audit trail
    (print {
      event: "case-transfer-cancelled",
      case-id: case-id,
      from: tx-sender,
      to: to-principal,
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Gets transfer information for a specific case transfer
;; @param case-id: The ID of the case
;; @param from-principal: The principal transferring
;; @param to-principal: The principal receiving
;; @returns: (response transfer-info uint) - the transfer info or error
(define-read-only (get-case-transfer (case-id uint) (from-principal principal) (to-principal principal))
  (match (map-get? case-transfers { case-id: case-id, from: from-principal, to: to-principal })
    transfer-data (ok transfer-data)
    ERR-TRANSFER-NOT-FOUND
  )
)

;; Gets the transfer history for a case
;; @param case-id: The ID of the case
;; @returns: (response history uint) - the transfer history or error
(define-read-only (get-case-transfer-history (case-id uint))
  (match (map-get? transfer-history case-id)
    history (ok history)
    (ok (list))
  )
)

;; Gets the number of transfers for a case
;; @param case-id: The ID of the case
;; @returns: (response uint uint) - the number of transfers
(define-read-only (get-transfer-count (case-id uint))
  (match (map-get? transfer-history case-id)
    history (ok (len history))
    (ok u0)
  )
)

;; Checks if a case transfer exists
;; @param case-id: The ID of the case
;; @param from-principal: The principal transferring
;; @param to-principal: The principal receiving
;; @returns: (response bool uint) - true if transfer exists
(define-read-only (transfer-exists (case-id uint) (from-principal principal) (to-principal principal))
  (ok (is-some (map-get? case-transfers { case-id: case-id, from: from-principal, to: to-principal })))
)

