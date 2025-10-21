import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;

describe("custody-roles contract", () => {
  describe("Role Assignment", () => {
    it("should allow admin to assign investigator role", () => {
      const { result } = simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "investigator"],
        deployer
      );
      expect(result).toBeOk(true);
    });

    it("should allow admin to assign forensic role", () => {
      const { result } = simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet2, "forensic"],
        deployer
      );
      expect(result).toBeOk(true);
    });

    it("should allow admin to assign legal role", () => {
      const { result } = simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet3, "legal"],
        deployer
      );
      expect(result).toBeOk(true);
    });

    it("should allow admin to assign admin role", () => {
      const { result } = simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "admin"],
        deployer
      );
      expect(result).toBeOk(true);
    });

    it("should reject non-admin attempting to assign role", () => {
      const { result } = simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet2, "investigator"],
        wallet1
      );
      expect(result).toBeErr(100); // ERR-UNAUTHORIZED
    });

    it("should reject invalid role", () => {
      const { result } = simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "invalid-role"],
        deployer
      );
      expect(result).toBeErr(101); // ERR-INVALID-ROLE
    });
  });

  describe("Role Revocation", () => {
    it("should allow admin to revoke role", () => {
      // First assign a role
      simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "investigator"],
        deployer
      );

      // Then revoke it
      const { result } = simnet.callPublicFn(
        "custody-roles",
        "revoke-role",
        [wallet1],
        deployer
      );
      expect(result).toBeOk(true);
    });

    it("should reject non-admin attempting to revoke role", () => {
      // First assign a role
      simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet2, "forensic"],
        deployer
      );

      // Try to revoke as non-admin
      const { result } = simnet.callPublicFn(
        "custody-roles",
        "revoke-role",
        [wallet2],
        wallet1
      );
      expect(result).toBeErr(100); // ERR-UNAUTHORIZED
    });
  });

  describe("Role Queries", () => {
    it("should return assigned role for principal", () => {
      // Assign a role
      simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "investigator"],
        deployer
      );

      // Query the role
      const { result } = simnet.callReadOnlyFn(
        "custody-roles",
        "get-role",
        [wallet1],
        deployer
      );
      expect(result).toBeOk("investigator");
    });

    it("should return error for principal without role", () => {
      const { result } = simnet.callReadOnlyFn(
        "custody-roles",
        "get-role",
        [wallet3],
        deployer
      );
      expect(result).toBeErr(102); // ERR-ROLE-NOT-FOUND
    });

    it("should correctly check if principal has specific role", () => {
      // Assign a role
      simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "investigator"],
        deployer
      );

      // Check for correct role
      const { result: correctRole } = simnet.callReadOnlyFn(
        "custody-roles",
        "has-role",
        [wallet1, "investigator"],
        deployer
      );
      expect(correctRole).toBeOk(true);

      // Check for incorrect role
      const { result: incorrectRole } = simnet.callReadOnlyFn(
        "custody-roles",
        "has-role",
        [wallet1, "forensic"],
        deployer
      );
      expect(incorrectRole).toBeOk(false);
    });

    it("should return false for has-role when principal has no role", () => {
      const { result } = simnet.callReadOnlyFn(
        "custody-roles",
        "has-role",
        [wallet3, "investigator"],
        deployer
      );
      expect(result).toBeOk(false);
    });
  });

  describe("Authorization Checks", () => {
    it("should return true for is-authorized when principal has role", () => {
      // Assign a role
      simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "investigator"],
        deployer
      );

      // Check authorization
      const { result } = simnet.callReadOnlyFn(
        "custody-roles",
        "is-authorized",
        [wallet1, "investigator"],
        deployer
      );
      expect(result).toBeBool(true);
    });

    it("should return false for is-authorized when principal lacks role", () => {
      // Assign a different role
      simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "investigator"],
        deployer
      );

      // Check for different role
      const { result } = simnet.callReadOnlyFn(
        "custody-roles",
        "is-authorized",
        [wallet1, "forensic"],
        deployer
      );
      expect(result).toBeBool(false);
    });

    it("should return false for is-authorized when principal has no role", () => {
      const { result } = simnet.callReadOnlyFn(
        "custody-roles",
        "is-authorized",
        [wallet3, "investigator"],
        deployer
      );
      expect(result).toBeBool(false);
    });
  });

  describe("Admin Queries", () => {
    it("should return the contract owner as admin", () => {
      const { result } = simnet.callReadOnlyFn(
        "custody-roles",
        "get-admin",
        [],
        deployer
      );
      expect(result).toBeOk(deployer);
    });
  });

  describe("Role Updates", () => {
    it("should allow updating a principal's role", () => {
      // Assign initial role
      simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "investigator"],
        deployer
      );

      // Update to different role
      const { result } = simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "forensic"],
        deployer
      );
      expect(result).toBeOk(true);

      // Verify the role was updated
      const { result: roleResult } = simnet.callReadOnlyFn(
        "custody-roles",
        "get-role",
        [wallet1],
        deployer
      );
      expect(roleResult).toBeOk("forensic");
    });
  });

  describe("Event Logging", () => {
    it("should emit role-assigned event when assigning role", () => {
      const { events } = simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "investigator"],
        deployer
      );

      // Check that print event was emitted
      expect(events.length).toBeGreaterThan(0);
    });

    it("should emit role-revoked event when revoking role", () => {
      // First assign a role
      simnet.callPublicFn(
        "custody-roles",
        "assign-role",
        [wallet1, "investigator"],
        deployer
      );

      // Then revoke and check events
      const { events } = simnet.callPublicFn(
        "custody-roles",
        "revoke-role",
        [wallet1],
        deployer
      );

      // Check that print event was emitted
      expect(events.length).toBeGreaterThan(0);
    });
  });
});
