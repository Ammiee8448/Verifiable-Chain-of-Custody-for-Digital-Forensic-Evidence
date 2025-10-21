import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;

describe("chain-of-custody contract", () => {
  describe("Check-In Actions", () => {
    it("should record check-in action", () => {
      const { result } = simnet.callPublicFn(
        "chain-of-custody",
        "record-checkin",
        [1, "Initial intake"],
        wallet1
      );
      expect(result).toBeOk(true);
    });

    it("should emit custody-action event for check-in", () => {
      const { events } = simnet.callPublicFn(
        "chain-of-custody",
        "record-checkin",
        [1, "Initial intake"],
        wallet1
      );
      expect(events.length).toBeGreaterThan(0);
    });
  });

  describe("Check-Out Actions", () => {
    it("should record check-out action", () => {
      const { result } = simnet.callPublicFn(
        "chain-of-custody",
        "record-checkout",
        [1, "For examination"],
        wallet1
      );
      expect(result).toBeOk(true);
    });

    it("should emit custody-action event for check-out", () => {
      const { events } = simnet.callPublicFn(
        "chain-of-custody",
        "record-checkout",
        [1, "For examination"],
        wallet1
      );
      expect(events.length).toBeGreaterThan(0);
    });
  });

  describe("Transfer Actions", () => {
    it("should record transfer action", () => {
      const { result } = simnet.callPublicFn(
        "chain-of-custody",
        "record-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );
      expect(result).toBeOk(true);
    });

    it("should emit custody-action event for transfer", () => {
      const { events } = simnet.callPublicFn(
        "chain-of-custody",
        "record-transfer",
        [1, wallet2, "Transfer to forensics lab"],
        wallet1
      );
      expect(events.length).toBeGreaterThan(0);
    });

    it("should record transfer between different principals", () => {
      // First transfer
      simnet.callPublicFn(
        "chain-of-custody",
        "record-transfer",
        [1, wallet2, "Transfer to forensics"],
        wallet1
      );

      // Second transfer
      const { result } = simnet.callPublicFn(
        "chain-of-custody",
        "record-transfer",
        [1, wallet3, "Transfer to legal"],
        wallet2
      );
      expect(result).toBeOk(true);
    });
  });

  describe("Removal Actions", () => {
    it("should record removal action", () => {
      const { result } = simnet.callPublicFn(
        "chain-of-custody",
        "record-removal",
        [1, "Evidence destroyed per protocol"],
        wallet1
      );
      expect(result).toBeOk(true);
    });

    it("should emit custody-action event for removal", () => {
      const { events } = simnet.callPublicFn(
        "chain-of-custody",
        "record-removal",
        [1, "Evidence destroyed per protocol"],
        wallet1
      );
      expect(events.length).toBeGreaterThan(0);
    });
  });

  describe("Custody History Queries", () => {
    it("should retrieve custody history for evidence", () => {
      // Record some actions
      simnet.callPublicFn(
        "chain-of-custody",
        "record-checkin",
        [1, "Initial intake"],
        wallet1
      );
      simnet.callPublicFn(
        "chain-of-custody",
        "record-checkout",
        [1, "For examination"],
        wallet1
      );

      // Get history
      const { result } = simnet.callReadOnlyFn(
        "chain-of-custody",
        "get-custody-history",
        [1],
        wallet1
      );
      expect(result).toBeOk();
    });

    it("should return empty list for evidence with no history", () => {
      const { result } = simnet.callReadOnlyFn(
        "chain-of-custody",
        "get-custody-history",
        [999],
        wallet1
      );
      expect(result).toBeOk();
    });

    it("should get custody action count", () => {
      // Record actions
      simnet.callPublicFn(
        "chain-of-custody",
        "record-checkin",
        [1, "Initial intake"],
        wallet1
      );
      simnet.callPublicFn(
        "chain-of-custody",
        "record-checkout",
        [1, "For examination"],
        wallet1
      );

      // Get count
      const { result } = simnet.callReadOnlyFn(
        "chain-of-custody",
        "get-custody-action-count",
        [1],
        wallet1
      );
      expect(result).toBeOk(2);
    });

    it("should return zero count for evidence with no history", () => {
      const { result } = simnet.callReadOnlyFn(
        "chain-of-custody",
        "get-custody-action-count",
        [999],
        wallet1
      );
      expect(result).toBeOk(0);
    });

    it("should get last custody action", () => {
      // Record actions
      simnet.callPublicFn(
        "chain-of-custody",
        "record-checkin",
        [1, "Initial intake"],
        wallet1
      );
      simnet.callPublicFn(
        "chain-of-custody",
        "record-checkout",
        [1, "For examination"],
        wallet1
      );

      // Get last action
      const { result } = simnet.callReadOnlyFn(
        "chain-of-custody",
        "get-last-custody-action",
        [1],
        wallet1
      );
      expect(result).toBeOk();
    });
  });

  describe("Complete Custody Chain", () => {
    it("should maintain complete chain of custody", () => {
      // Check-in
      simnet.callPublicFn(
        "chain-of-custody",
        "record-checkin",
        [1, "Initial intake"],
        wallet1
      );

      // Check-out
      simnet.callPublicFn(
        "chain-of-custody",
        "record-checkout",
        [1, "For examination"],
        wallet1
      );

      // Transfer
      simnet.callPublicFn(
        "chain-of-custody",
        "record-transfer",
        [1, wallet2, "Transfer to forensics"],
        wallet1
      );

      // Check-in at new location
      simnet.callPublicFn(
        "chain-of-custody",
        "record-checkin",
        [1, "Received at forensics lab"],
        wallet2
      );

      // Get final history
      const { result } = simnet.callReadOnlyFn(
        "chain-of-custody",
        "get-custody-history",
        [1],
        wallet1
      );
      expect(result).toBeOk();

      // Verify action count
      const { result: countResult } = simnet.callReadOnlyFn(
        "chain-of-custody",
        "get-custody-action-count",
        [1],
        wallet1
      );
      expect(countResult).toBeOk(4);
    });
  });
});
