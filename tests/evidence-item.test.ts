import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;

describe("evidence-item contract", () => {
  describe("Evidence Registration", () => {
    it("should register new evidence as NFT", () => {
      const { result } = simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );
      expect(result).toBeOk(1);
    });

    it("should increment evidence ID on each registration", () => {
      // Register first evidence
      const { result: result1 } = simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );
      expect(result1).toBeOk(1);

      // Register second evidence
      const { result: result2 } = simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["xyz789uvw012", "USB drive", "Lab B", 1],
        wallet2
      );
      expect(result2).toBeOk(2);
    });

    it("should initialize evidence with checkedin status", () => {
      // Register evidence
      simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );

      // Get status
      const { result } = simnet.callReadOnlyFn(
        "evidence-item",
        "get-evidence-status",
        [1],
        wallet1
      );
      expect(result).toBeOk("checkedin");
    });

    it("should set registrant as initial custodian", () => {
      // Register evidence
      simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );

      // Get owner
      const { result } = simnet.callReadOnlyFn(
        "evidence-item",
        "get-evidence-owner",
        [1],
        wallet1
      );
      expect(result).toBeOk(wallet1);
    });
  });

  describe("Evidence Status Updates", () => {
    it("should update evidence status to checkedout", () => {
      // Register evidence
      simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );

      // Update status
      const { result } = simnet.callPublicFn(
        "evidence-item",
        "update-evidence-status",
        [1, "checkedout"],
        wallet1
      );
      expect(result).toBeOk(true);

      // Verify status
      const { result: statusResult } = simnet.callReadOnlyFn(
        "evidence-item",
        "get-evidence-status",
        [1],
        wallet1
      );
      expect(statusResult).toBeOk("checkedout");
    });

    it("should update evidence status to removed", () => {
      // Register evidence
      simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );

      // Update status
      const { result } = simnet.callPublicFn(
        "evidence-item",
        "update-evidence-status",
        [1, "removed"],
        wallet1
      );
      expect(result).toBeOk(true);

      // Verify status
      const { result: statusResult } = simnet.callReadOnlyFn(
        "evidence-item",
        "get-evidence-status",
        [1],
        wallet1
      );
      expect(statusResult).toBeOk("removed");
    });

    it("should reject invalid status", () => {
      // Register evidence
      simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );

      // Try invalid status
      const { result } = simnet.callPublicFn(
        "evidence-item",
        "update-evidence-status",
        [1, "invalid"],
        wallet1
      );
      expect(result).toBeErr(202); // ERR-INVALID-STATUS
    });

    it("should reject status update for non-existent evidence", () => {
      const { result } = simnet.callPublicFn(
        "evidence-item",
        "update-evidence-status",
        [999, "checkedout"],
        wallet1
      );
      expect(result).toBeErr(201); // ERR-EVIDENCE-NOT-FOUND
    });
  });

  describe("Evidence Custodian Transfer", () => {
    it("should transfer evidence to new custodian", () => {
      // Register evidence
      simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );

      // Transfer to new custodian
      const { result } = simnet.callPublicFn(
        "evidence-item",
        "update-evidence-custodian",
        [1, wallet2],
        wallet1
      );
      expect(result).toBeOk(true);

      // Verify new owner
      const { result: ownerResult } = simnet.callReadOnlyFn(
        "evidence-item",
        "get-evidence-owner",
        [1],
        wallet1
      );
      expect(ownerResult).toBeOk(wallet2);
    });

    it("should reject custodian transfer for non-existent evidence", () => {
      const { result } = simnet.callPublicFn(
        "evidence-item",
        "update-evidence-custodian",
        [999, wallet2],
        wallet1
      );
      expect(result).toBeErr(201); // ERR-EVIDENCE-NOT-FOUND
    });
  });

  describe("Evidence Queries", () => {
    it("should retrieve evidence metadata", () => {
      // Register evidence
      simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );

      // Get metadata
      const { result } = simnet.callReadOnlyFn(
        "evidence-item",
        "get-evidence-metadata",
        [1],
        wallet1
      );
      expect(result).toBeOk();
    });

    it("should get evidence hash", () => {
      // Register evidence
      simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );

      // Get hash
      const { result } = simnet.callReadOnlyFn(
        "evidence-item",
        "get-evidence-hash",
        [1],
        wallet1
      );
      expect(result).toBeOk("abc123def456");
    });

    it("should return error for non-existent evidence", () => {
      const { result } = simnet.callReadOnlyFn(
        "evidence-item",
        "get-evidence-metadata",
        [999],
        wallet1
      );
      expect(result).toBeErr(201); // ERR-EVIDENCE-NOT-FOUND
    });

    it("should get next evidence ID", () => {
      const { result } = simnet.callReadOnlyFn(
        "evidence-item",
        "get-next-evidence-id",
        [],
        wallet1
      );
      expect(result).toBeOk(1);
    });
  });

  describe("Event Logging", () => {
    it("should emit evidence-registered event", () => {
      const { events } = simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );
      expect(events.length).toBeGreaterThan(0);
    });

    it("should emit evidence-status-updated event", () => {
      // Register evidence
      simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );

      // Update status and check events
      const { events } = simnet.callPublicFn(
        "evidence-item",
        "update-evidence-status",
        [1, "checkedout"],
        wallet1
      );
      expect(events.length).toBeGreaterThan(0);
    });

    it("should emit evidence-custodian-updated event", () => {
      // Register evidence
      simnet.callPublicFn(
        "evidence-item",
        "register-evidence",
        ["abc123def456", "Encrypted laptop", "Lab A", 1],
        wallet1
      );

      // Transfer and check events
      const { events } = simnet.callPublicFn(
        "evidence-item",
        "update-evidence-custodian",
        [1, wallet2],
        wallet1
      );
      expect(events.length).toBeGreaterThan(0);
    });
  });
});
