import { describe, expect, it, vi } from "vitest";

import { formatQor, pollResults } from "../src/features/polls/tally/pollResults";
import { stakeOf, sumDelegations } from "../src/features/polls/tally/stakeAtHeight";

const VOTER = "0xDDD30b7cD100c03cC4cDF9739E135890e2CBF75d";

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("poll results", () => {
  it("weights by stake and counts heads, including a voter with no stake", () => {
    const r = pollResults(["Yes", "No", "Abstain"], [
      { voter: "a", option: 0, stake: 999_999n },
      { voter: "b", option: 1, stake: 0n },
      { voter: "c", option: 0, stake: 0n },
    ]);
    expect(r.totalStake).toBe(999_999n);
    expect(r.options[0]).toMatchObject({ accounts: 2, stake: 999_999n, stakeShare: 1 });
    expect(r.options[1]).toMatchObject({ accounts: 1, stakeShare: 0 });
    expect(r.options[0].headShare).toBeCloseTo(2 / 3);
    expect(r.options[2]).toMatchObject({ accounts: 0, headShare: 0 });
  });

  it("shows zero shares when nobody voted", () => {
    const r = pollResults(["A", "B"], []);
    expect(r.options.every((o) => o.stakeShare === 0 && o.headShare === 0)).toBe(true);
  });

  it("formats uqor as QOR", () => {
    expect(formatQor(999_999n)).toBe("0.999999");
    expect(formatQor(16_000_000n)).toBe("16");
  });
});

describe("stake at a height", () => {
  // Saved answer for voter A at the poll's snapshot height 11127435 (live run, 2 Dec 2026).
  const atHeight = {
    delegation_responses: [{ balance: { denom: "uqor", amount: "999999" } }],
    pagination: { next_key: null },
  };

  it("sums the uqor delegations", () => {
    expect(sumDelegations(atHeight)).toBe(999_999n);
  });

  it("asks for the snapshot height", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(reply(200, atHeight));
    await expect(stakeOf(VOTER, 11127435n, fetchImpl)).resolves.toEqual({ stake: 999_999n, atHeight: true });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toContain("/delegations/qor1mhfsklx3qrqre3xdl9eeuy6cjr3vha6ap99g07");
    expect(init.headers["x-cosmos-block-height"]).toBe("11127435");
  });

  it("falls back to stake now when the height is pruned (HTTP 500, code 38)", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(reply(500, { code: 38, message: "failed to load state at height 1" }))
      .mockResolvedValueOnce(reply(200, atHeight));
    await expect(stakeOf(VOTER, 1n, fetchImpl)).resolves.toEqual({ stake: 999_999n, atHeight: false });
  });

  it("passes other errors on", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(reply(500, { code: 13, message: "internal" }));
    await expect(stakeOf(VOTER, 5n, fetchImpl)).rejects.toThrow("internal");
  });
});
