;; title: custody-roles
;; version: 1.0.0
;; summary: Role-Based Access Control (RBAC) for forensic evidence chain of custody
;; description: Manages role assignments and authorization checks for investigators, technicians, legal roles, and admins

;; ===== CONSTANTS =====

;; Error codes (100-199: Authorization errors)
(define-constant ERR-UNAUTHORIZED (err u100))
(define-constant ERR-INVALID-ROLE (err u101))
(define-constant ERR-ROLE-NOT-FOUND (err u102))
(define-constant ERR-INVALID-PRINCIPAL (err u103))

;; Valid role constants
(define-constant ROLE-ADMIN "admin")
(define-constant ROLE-INVESTIGATOR "investigator")
(define-constant ROLE-FORENSIC "forensic")
(define-constant ROLE-LEGAL "legal")

;; Contract owner set at deployment
(define-constant CONTRACT-OWNER tx-sender)

;; ===== DATA STRUCTURES =====

;; Map to store role assignments: principal -> role (string-ascii 32)
;; Stores the assigned role for each principal in the system
(define-map roles principal (string-ascii 32))

;; ===== PRIVATE FUNCTIONS =====

;; Validates that a role string is one of the allowed roles
;; @param role: The role string to validate
;; @returns: true if valid, false otherwise
(define-private (is-valid-role (role (string-ascii 32)))
  (or
    (is-eq role ROLE-ADMIN)
    (or
      (is-eq role ROLE-INVESTIGATOR)
      (or
        (is-eq role ROLE-FORENSIC)
        (is-eq role ROLE-LEGAL)
      )
    )
  )
)

;; Checks if the caller is the contract owner/admin
;; @returns: true if caller is admin, false otherwise
(define-private (is-admin)
  (is-eq contract-caller CONTRACT-OWNER)
)

;; ===== PUBLIC FUNCTIONS =====

;; Assigns a role to a principal
;; Only the contract owner can assign roles
;; @param principal-addr: The principal to assign a role to
;; @param role: The role to assign (must be valid)
;; @returns: (response bool uint) - success or error code
(define-public (assign-role (principal-addr principal) (role (string-ascii 32)))
  (begin
    ;; Check authorization - only admin can assign roles
    (asserts! (is-admin) ERR-UNAUTHORIZED)

    ;; Validate the role is one of the allowed roles
    (asserts! (is-valid-role role) ERR-INVALID-ROLE)

    ;; Assign the role to the principal
    (map-set roles principal-addr role)

    ;; Emit event for audit trail
    (print {
      event: "role-assigned",
      principal: principal-addr,
      role: role,
      assigned-by: contract-caller,
      block-height: stacks-block-height
    })

    (ok true)
  )
)

;; Removes a role from a principal (revokes access)
;; Only the contract owner can revoke roles
;; @param principal-addr: The principal to revoke role from
;; @returns: (response bool uint) - success or error code
(define-public (revoke-role (principal-addr principal))
  (begin
    ;; Check authorization - only admin can revoke roles
    (asserts! (is-admin) ERR-UNAUTHORIZED)

    ;; Remove the role from the principal
    (map-delete roles principal-addr)

    ;; Emit event for audit trail
    (print {
      event: "role-revoked",
      principal: principal-addr,
      revoked-by: contract-caller,
      block-height: stacks-block-height
    })

    (ok true)
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Gets the role assigned to a principal
;; @param principal-addr: The principal to query
;; @returns: (response (string-utf8 16) uint) - the role or error
(define-read-only (get-role (principal-addr principal))
  (match (map-get? roles principal-addr)
    role (ok role)
    ERR-ROLE-NOT-FOUND
  )
)

;; Checks if a principal has a specific role
;; @param principal-addr: The principal to check
;; @param required-role: The role to check for
;; @returns: (response bool uint) - true if principal has role, false otherwise
(define-read-only (has-role (principal-addr principal) (required-role (string-ascii 32)))
  (match (map-get? roles principal-addr)
    role (ok (is-eq role required-role))
    (ok false)
  )
)

;; Checks if a principal is authorized for a specific role
;; This is a convenience function that returns true/false instead of response
;; @param principal-addr: The principal to check
;; @param required-role: The role to check for
;; @returns: bool - true if authorized, false otherwise
(define-read-only (is-authorized (principal-addr principal) (required-role (string-ascii 32)))
  (match (map-get? roles principal-addr)
    role (is-eq role required-role)
    false
  )
)

;; Gets the contract owner/admin principal
;; @returns: (response principal uint) - the admin principal
(define-read-only (get-admin)
  (ok CONTRACT-OWNER)
)

