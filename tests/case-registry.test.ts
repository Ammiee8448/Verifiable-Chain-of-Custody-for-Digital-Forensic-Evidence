import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;

describe("case-registry contract", () => {
  describe("Case Creation", () => {
    it("should create a new case", () => {
      const { result } = simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );
      expect(result).toBeOk(1);
    });

    it("should increment case ID on each creation", () => {
      // Create first case
      const { result: result1 } = simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );
      expect(result1).toBeOk(1);

      // Create second case
      const { result: result2 } = simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet2],
        deployer
      );
      expect(result2).toBeOk(2);
    });

    it("should initialize case with pending status", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Get the case status
      const { result } = simnet.callReadOnlyFn(
        "case-registry",
        "get-case-status",
        [1],
        deployer
      );
      expect(result).toBeOk("pending");
    });

    it("should assign investigator to case", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Get the investigator
      const { result } = simnet.callReadOnlyFn(
        "case-registry",
        "get-case-investigator",
        [1],
        deployer
      );
      expect(result).toBeOk(wallet1);
    });
  });

  describe("Case Status Updates", () => {
    it("should update case status to in-progress", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Update status
      const { result } = simnet.callPublicFn(
        "case-registry",
        "update-case-status",
        [1, "in-progress"],
        deployer
      );
      expect(result).toBeOk(true);

      // Verify status was updated
      const { result: statusResult } = simnet.callReadOnlyFn(
        "case-registry",
        "get-case-status",
        [1],
        deployer
      );
      expect(statusResult).toBeOk("in-progress");
    });

    it("should update case status to closed", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Update status to closed
      const { result } = simnet.callPublicFn(
        "case-registry",
        "update-case-status",
        [1, "closed"],
        deployer
      );
      expect(result).toBeOk(true);

      // Verify status was updated
      const { result: statusResult } = simnet.callReadOnlyFn(
        "case-registry",
        "get-case-status",
        [1],
        deployer
      );
      expect(statusResult).toBeOk("closed");
    });

    it("should reject invalid status", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Try to update with invalid status
      const { result } = simnet.callPublicFn(
        "case-registry",
        "update-case-status",
        [1, "invalid-status"],
        deployer
      );
      expect(result).toBeErr(202); // ERR-INVALID-STATUS
    });

    it("should reject status update for non-existent case", () => {
      const { result } = simnet.callPublicFn(
        "case-registry",
        "update-case-status",
        [999, "in-progress"],
        deployer
      );
      expect(result).toBeErr(201); // ERR-CASE-NOT-FOUND
    });
  });

  describe("Evidence Management", () => {
    it("should add evidence to case", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Add evidence
      const { result } = simnet.callPublicFn(
        "case-registry",
        "add-evidence-to-case",
        [1, 1001],
        deployer
      );
      expect(result).toBeOk(true);
    });

    it("should maintain evidence list for case", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Add multiple evidence items
      simnet.callPublicFn(
        "case-registry",
        "add-evidence-to-case",
        [1, 1001],
        deployer
      );
      simnet.callPublicFn(
        "case-registry",
        "add-evidence-to-case",
        [1, 1002],
        deployer
      );

      // Get evidence list
      const { result } = simnet.callReadOnlyFn(
        "case-registry",
        "get-case-evidence-list",
        [1],
        deployer
      );
      expect(result).toBeOk();
    });

    it("should reject adding evidence to non-existent case", () => {
      const { result } = simnet.callPublicFn(
        "case-registry",
        "add-evidence-to-case",
        [999, 1001],
        deployer
      );
      expect(result).toBeErr(201); // ERR-CASE-NOT-FOUND
    });
  });

  describe("Case Queries", () => {
    it("should retrieve full case data", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Get case data
      const { result } = simnet.callReadOnlyFn(
        "case-registry",
        "get-case",
        [1],
        deployer
      );
      expect(result).toBeOk();
    });

    it("should return error for non-existent case", () => {
      const { result } = simnet.callReadOnlyFn(
        "case-registry",
        "get-case",
        [999],
        deployer
      );
      expect(result).toBeErr(201); // ERR-CASE-NOT-FOUND
    });

    it("should get next case ID", () => {
      const { result } = simnet.callReadOnlyFn(
        "case-registry",
        "get-next-case-id",
        [],
        deployer
      );
      expect(result).toBeOk(1);
    });

    it("should get case creation timestamp", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Get timestamp
      const { result } = simnet.callReadOnlyFn(
        "case-registry",
        "get-case-creation-timestamp",
        [1],
        deployer
      );
      expect(result).toBeOk();
    });
  });

  describe("Event Logging", () => {
    it("should emit case-created event", () => {
      const { events } = simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );
      expect(events.length).toBeGreaterThan(0);
    });

    it("should emit case-status-updated event", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Update status and check events
      const { events } = simnet.callPublicFn(
        "case-registry",
        "update-case-status",
        [1, "in-progress"],
        deployer
      );
      expect(events.length).toBeGreaterThan(0);
    });

    it("should emit evidence-added-to-case event", () => {
      // Create a case
      simnet.callPublicFn(
        "case-registry",
        "create-case",
        [wallet1],
        deployer
      );

      // Add evidence and check events
      const { events } = simnet.callPublicFn(
        "case-registry",
        "add-evidence-to-case",
        [1, 1001],
        deployer
      );
      expect(events.length).toBeGreaterThan(0);
    });
  });
});
