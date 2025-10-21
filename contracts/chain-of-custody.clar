;; title: chain-of-custody
;; version: 1.0.0
;; summary: Evidence Chain of Custody Tracking
;; description: Implements immutable chain of custody records for evidence with complete action history

;; ===== CONSTANTS =====

;; Error codes
(define-constant ERR-UNAUTHORIZED (err u100))
(define-constant ERR-INVALID-EVIDENCE-ID (err u200))
(define-constant ERR-EVIDENCE-NOT-FOUND (err u201))
(define-constant ERR-INVALID-ACTION (err u202))
(define-constant ERR-INVALID-OPERATION (err u301))

;; Valid custody action constants
(define-constant ACTION-CHECKIN "check-in")
(define-constant ACTION-CHECKOUT "check-out")
(define-constant ACTION-TRANSFER "transfer")
(define-constant ACTION-REMOVAL "removal")

;; Contract owner set at deployment
(define-constant CONTRACT-OWNER tx-sender)

;; ===== DATA STRUCTURES =====

;; Map to store custody history: evidence-id -> list of custody actions
;; Each action contains: action, from, to, timestamp, reason
(define-map custody-history uint (list 100 {
  action: (string-ascii 16),
  from: principal,
  to: principal,
  timestamp: uint,
  reason: (string-ascii 64)
}))

;; ===== PRIVATE FUNCTIONS =====

;; Validates that an action string is one of the allowed actions
;; @param action: The action string to validate
;; @returns: true if valid, false otherwise
(define-private (is-valid-action (action (string-ascii 16)))
  (or
    (is-eq action ACTION-CHECKIN)
    (or
      (is-eq action ACTION-CHECKOUT)
      (or
        (is-eq action ACTION-TRANSFER)
        (is-eq action ACTION-REMOVAL)
      )
    )
  )
)

;; ===== PUBLIC FUNCTIONS =====

;; Records a check-in action for evidence
;; @param evidence-id: The ID of the evidence
;; @param reason: Reason for check-in
;; @returns: (response bool uint) - success or error code
(define-public (record-checkin (evidence-id uint) (reason (string-ascii 64)))
  (let (
    (current-history (default-to (list) (map-get? custody-history evidence-id)))
    (current-timestamp stacks-block-height)
    (new-action {
      action: ACTION-CHECKIN,
      from: tx-sender,
      to: tx-sender,
      timestamp: current-timestamp,
      reason: reason
    })
  )
    ;; Add action to history
    (map-set custody-history evidence-id
      (unwrap! (as-max-len? (append current-history new-action) u100) ERR-INVALID-OPERATION)
    )

    ;; Emit event for audit trail
    (print {
      event: "custody-action",
      action: ACTION-CHECKIN,
      evidence-id: evidence-id,
      from: tx-sender,
      to: tx-sender,
      reason: reason,
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; Records a check-out action for evidence
;; @param evidence-id: The ID of the evidence
;; @param reason: Reason for check-out
;; @returns: (response bool uint) - success or error code
(define-public (record-checkout (evidence-id uint) (reason (string-ascii 64)))
  (let (
    (current-history (default-to (list) (map-get? custody-history evidence-id)))
    (current-timestamp stacks-block-height)
    (new-action {
      action: ACTION-CHECKOUT,
      from: tx-sender,
      to: tx-sender,
      timestamp: current-timestamp,
      reason: reason
    })
  )
    ;; Add action to history
    (map-set custody-history evidence-id
      (unwrap! (as-max-len? (append current-history new-action) u100) ERR-INVALID-OPERATION)
    )

    ;; Emit event for audit trail
    (print {
      event: "custody-action",
      action: ACTION-CHECKOUT,
      evidence-id: evidence-id,
      from: tx-sender,
      to: tx-sender,
      reason: reason,
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; Records a transfer action for evidence
;; @param evidence-id: The ID of the evidence
;; @param to-principal: The principal receiving the evidence
;; @param reason: Reason for transfer
;; @returns: (response bool uint) - success or error code
(define-public (record-transfer (evidence-id uint) (to-principal principal) (reason (string-ascii 64)))
  (let (
    (current-history (default-to (list) (map-get? custody-history evidence-id)))
    (current-timestamp stacks-block-height)
    (new-action {
      action: ACTION-TRANSFER,
      from: tx-sender,
      to: to-principal,
      timestamp: current-timestamp,
      reason: reason
    })
  )
    ;; Add action to history
    (map-set custody-history evidence-id
      (unwrap! (as-max-len? (append current-history new-action) u100) ERR-INVALID-OPERATION)
    )

    ;; Emit event for audit trail
    (print {
      event: "custody-action",
      action: ACTION-TRANSFER,
      evidence-id: evidence-id,
      from: tx-sender,
      to: to-principal,
      reason: reason,
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; Records a removal action for evidence
;; @param evidence-id: The ID of the evidence
;; @param reason: Reason for removal
;; @returns: (response bool uint) - success or error code
(define-public (record-removal (evidence-id uint) (reason (string-ascii 64)))
  (let (
    (current-history (default-to (list) (map-get? custody-history evidence-id)))
    (current-timestamp stacks-block-height)
    (new-action {
      action: ACTION-REMOVAL,
      from: tx-sender,
      to: tx-sender,
      timestamp: current-timestamp,
      reason: reason
    })
  )
    ;; Add action to history
    (map-set custody-history evidence-id
      (unwrap! (as-max-len? (append current-history new-action) u100) ERR-INVALID-OPERATION)
    )

    ;; Emit event for audit trail
    (print {
      event: "custody-action",
      action: ACTION-REMOVAL,
      evidence-id: evidence-id,
      from: tx-sender,
      to: tx-sender,
      reason: reason,
      timestamp: current-timestamp
    })

    (ok true)
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Gets the complete custody history for evidence
;; @param evidence-id: The ID of the evidence
;; @returns: (response history uint) - the custody history or error
(define-read-only (get-custody-history (evidence-id uint))
  (match (map-get? custody-history evidence-id)
    history (ok history)
    (ok (list))
  )
)

;; Gets the number of custody actions for evidence
;; @param evidence-id: The ID of the evidence
;; @returns: (response uint uint) - the number of actions
(define-read-only (get-custody-action-count (evidence-id uint))
  (match (map-get? custody-history evidence-id)
    history (ok (len history))
    (ok u0)
  )
)

;; Gets the last custody action for evidence
;; @param evidence-id: The ID of the evidence
;; @returns: (response action uint) - the last action or error
(define-read-only (get-last-custody-action (evidence-id uint))
  (match (map-get? custody-history evidence-id)
    history (match (element-at? history (- (len history) u1))
      action (ok action)
      (err u300)
    )
    (err u201)
  )
)

