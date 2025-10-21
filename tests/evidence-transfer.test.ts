import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;

describe("evidence-transfer contract", () => {
  describe("Case Transfer Initiation", () => {
    it("should initiate case transfer", () => {
      const { result } = simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );
      expect(result).toBeOk(true);
    });

    it("should emit case-transfer-initiated event", () => {
      const { events } = simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );
      expect(events.length).toBeGreaterThan(0);
    });

    it("should reject duplicate transfer initiation", () => {
      // First transfer
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );

      // Duplicate transfer
      const { result } = simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );
      expect(result).toBeErr(202); // ERR-INVALID-TRANSFER
    });
  });

  describe("Case Transfer Completion", () => {
    it("should complete case transfer", () => {
      // Initiate transfer
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );

      // Complete transfer
      const { result } = simnet.callPublicFn(
        "evidence-transfer",
        "complete-case-transfer",
        [1, wallet1],
        wallet2
      );
      expect(result).toBeOk(true);
    });

    it("should emit case-transfer-completed event", () => {
      // Initiate transfer
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );

      // Complete transfer and check events
      const { events } = simnet.callPublicFn(
        "evidence-transfer",
        "complete-case-transfer",
        [1, wallet1],
        wallet2
      );
      expect(events.length).toBeGreaterThan(0);
    });

    it("should reject completion of non-existent transfer", () => {
      const { result } = simnet.callPublicFn(
        "evidence-transfer",
        "complete-case-transfer",
        [999, wallet1],
        wallet2
      );
      expect(result).toBeErr(203); // ERR-TRANSFER-NOT-FOUND
    });
  });

  describe("Case Transfer Cancellation", () => {
    it("should cancel pending case transfer", () => {
      // Initiate transfer
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );

      // Cancel transfer
      const { result } = simnet.callPublicFn(
        "evidence-transfer",
        "cancel-case-transfer",
        [1, wallet2],
        wallet1
      );
      expect(result).toBeOk(true);
    });

    it("should emit case-transfer-cancelled event", () => {
      // Initiate transfer
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );

      // Cancel and check events
      const { events } = simnet.callPublicFn(
        "evidence-transfer",
        "cancel-case-transfer",
        [1, wallet2],
        wallet1
      );
      expect(events.length).toBeGreaterThan(0);
    });

    it("should reject cancellation of non-existent transfer", () => {
      const { result } = simnet.callPublicFn(
        "evidence-transfer",
        "cancel-case-transfer",
        [999, wallet2],
        wallet1
      );
      expect(result).toBeErr(203); // ERR-TRANSFER-NOT-FOUND
    });

    it("should allow re-initiation after cancellation", () => {
      // Initiate transfer
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );

      // Cancel transfer
      simnet.callPublicFn(
        "evidence-transfer",
        "cancel-case-transfer",
        [1, wallet2],
        wallet1
      );

      // Re-initiate transfer
      const { result } = simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );
      expect(result).toBeOk(true);
    });
  });

  describe("Transfer Queries", () => {
    it("should retrieve case transfer information", () => {
      // Initiate transfer
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );

      // Get transfer info
      const { result } = simnet.callReadOnlyFn(
        "evidence-transfer",
        "get-case-transfer",
        [1, wallet1, wallet2],
        wallet1
      );
      expect(result).toBeOk();
    });

    it("should return error for non-existent transfer", () => {
      const { result } = simnet.callReadOnlyFn(
        "evidence-transfer",
        "get-case-transfer",
        [999, wallet1, wallet2],
        wallet1
      );
      expect(result).toBeErr(203); // ERR-TRANSFER-NOT-FOUND
    });

    it("should get case transfer history", () => {
      // Initiate multiple transfers
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics"],
        wallet1
      );
      simnet.callPublicFn(
        "evidence-transfer",
        "complete-case-transfer",
        [1, wallet1],
        wallet2
      );
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet3, "Transfer to legal"],
        wallet2
      );

      // Get history
      const { result } = simnet.callReadOnlyFn(
        "evidence-transfer",
        "get-case-transfer-history",
        [1],
        wallet1
      );
      expect(result).toBeOk();
    });

    it("should return empty history for case with no transfers", () => {
      const { result } = simnet.callReadOnlyFn(
        "evidence-transfer",
        "get-case-transfer-history",
        [999],
        wallet1
      );
      expect(result).toBeOk();
    });

    it("should get transfer count for case", () => {
      // Initiate transfers
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics"],
        wallet1
      );
      simnet.callPublicFn(
        "evidence-transfer",
        "complete-case-transfer",
        [1, wallet1],
        wallet2
      );

      // Get count
      const { result } = simnet.callReadOnlyFn(
        "evidence-transfer",
        "get-transfer-count",
        [1],
        wallet1
      );
      expect(result).toBeOk(1);
    });

    it("should return zero count for case with no transfers", () => {
      const { result } = simnet.callReadOnlyFn(
        "evidence-transfer",
        "get-transfer-count",
        [999],
        wallet1
      );
      expect(result).toBeOk(0);
    });

    it("should check if transfer exists", () => {
      // Initiate transfer
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics"],
        wallet1
      );

      // Check existence
      const { result } = simnet.callReadOnlyFn(
        "evidence-transfer",
        "transfer-exists",
        [1, wallet1, wallet2],
        wallet1
      );
      expect(result).toBeOk(true);
    });

    it("should return false for non-existent transfer check", () => {
      const { result } = simnet.callReadOnlyFn(
        "evidence-transfer",
        "transfer-exists",
        [999, wallet1, wallet2],
        wallet1
      );
      expect(result).toBeOk(false);
    });
  });

  describe("Multi-Step Transfer Chain", () => {
    it("should handle complete transfer chain", () => {
      // Initiate transfer from wallet1 to wallet2
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet2, "Transfer to forensics"],
        wallet1
      );

      // Complete transfer
      simnet.callPublicFn(
        "evidence-transfer",
        "complete-case-transfer",
        [1, wallet1],
        wallet2
      );

      // Initiate transfer from wallet2 to wallet3
      simnet.callPublicFn(
        "evidence-transfer",
        "initiate-case-transfer",
        [1, wallet3, "Transfer to legal"],
        wallet2
      );

      // Complete second transfer
      const { result } = simnet.callPublicFn(
        "evidence-transfer",
        "complete-case-transfer",
        [1, wallet2],
        wallet3
      );
      expect(result).toBeOk(true);

      // Verify transfer count
      const { result: countResult } = simnet.callReadOnlyFn(
        "evidence-transfer",
        "get-transfer-count",
        [1],
        wallet1
      );
      expect(countResult).toBeOk(2);
    });
  });
});
