import { describe, expect, it } from "vitest";

import { evaluateTally } from "../src/features/proposals/tallyRules";

// The testnet's own parameters (GET /cosmos/gov/v1/params/tallying).
const params = { quorum: 0.334, threshold: 0.5, vetoThreshold: 0.334, expeditedThreshold: 0.667 };
const t = (yes: bigint, abstain: bigint, no: bigint, veto: bigint) => ({ yes, abstain, no, veto });

describe("tally rules", () => {
  it("fails without quorum", () => {
    expect(evaluateTally(t(300n, 0n, 0n, 0n), 1000n, params).outcome).toBe("noQuorum");
  });

  it("counts abstain towards quorum but not towards the threshold", () => {
    const v = evaluateTally(t(100n, 300n, 50n, 0n), 1000n, params);
    expect(v.quorumMet).toBe(true);
    expect(v.yesShare).toBeCloseTo(100 / 150, 5);
    expect(v.outcome).toBe("passes");
  });

  it("fails when everyone abstains", () => {
    expect(evaluateTally(t(0n, 400n, 0n, 0n), 1000n, params).outcome).toBe("allAbstain");
  });

  it("vetoes above a third of all votes, even with a yes majority", () => {
    expect(evaluateTally(t(500n, 0n, 0n, 260n), 1000n, params).outcome).toBe("vetoed");
  });

  it("needs strictly more than half of non-abstain votes", () => {
    expect(evaluateTally(t(200n, 0n, 200n, 0n), 1000n, params).outcome).toBe("fails");
    expect(evaluateTally(t(201n, 0n, 200n, 0n), 1000n, params).outcome).toBe("passes");
  });

  it("uses the higher threshold for expedited proposals", () => {
    expect(evaluateTally(t(600n, 0n, 400n, 0n), 1000n, params, true).outcome).toBe("fails");
  });
});
