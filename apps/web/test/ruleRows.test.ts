import { describe, expect, it } from "vitest";

import { ruleRowsView } from "../src/features/proposals/ruleRowsView";
import type { Tally } from "../src/features/proposals/govRest";

const params = { quorum: 0.334, threshold: 0.5, vetoThreshold: 0.334, expeditedThreshold: 0.667 };
const t = (yes: bigint, no: bigint, veto: bigint, abstain: bigint): Tally => ({ yes, no, veto, abstain });
const OPEN = "PROPOSAL_STATUS_VOTING_PERIOD";

describe("rule rows", () => {
  it("uses bonded stake for turnout and Yes/No/veto votes for the decision", () => {
    const v = ruleRowsView({ tally: t(100n, 20n, 30n, 50n), bonded: 1000n, params, expedited: false, status: OPEN });
    expect(v.turnoutShare).toBeCloseTo(0.2, 6);
    expect(v.yesShare).toBeCloseTo(100 / 150, 6);
    expect(v.decision.map((s) => s.key)).toEqual(["yes", "no", "veto"]);
    expect(v.turnout.map((s) => s.key)).toEqual(["yes", "no", "veto", "abstain"]);
    expect(v.vetoShare).toBeCloseTo(30 / 200, 6);
    expect(v.checks[0].state).toBe("pending");
  });

  it("never labels a tiny non-zero vote as 0%", () => {
    const v = ruleRowsView({ tally: t(0n, 0n, 0n, 1_000_000n), bonded: 338_170_843_701_690_763n, params, expedited: false, status: "PROPOSAL_STATUS_REJECTED" });
    expect(v.turnoutText).toBe("< 0.01%");
    expect(v.turnout.find((s) => s.key === "abstain")?.shareText).toBe("< 0.01%");
    expect(v.turnout.find((s) => s.key === "yes")?.shareText).toBe("0%");
  });

  it("says when everyone abstained", () => {
    const v = ruleRowsView({ tally: t(0n, 0n, 0n, 500n), bonded: 1000n, params, expedited: false, status: OPEN });
    expect(v.checks[1].answer).toBe("No one voted Yes or No");
  });

  it("uses the expedited threshold for expedited proposals", () => {
    const v = ruleRowsView({ tally: t(60n, 40n, 0n, 0n), bonded: 100n, params, expedited: true, status: OPEN });
    expect(v.threshold).toBe(0.667);
    expect(v.checks[1].answer.startsWith("No")).toBe(true);
  });

  it("takes the chain's verdict for closed proposals instead of recomputing quorum", () => {
    // Bonded stake is read today, so a passed proposal may look below quorum now.
    const v = ruleRowsView({ tally: t(10n, 0n, 0n, 0n), bonded: 1000n, params, expedited: false, status: "PROPOSAL_STATUS_PASSED" });
    expect(v.checks[0].state).toBe("ok");
    expect(v.summary.startsWith("Passed.")).toBe(true);
  });

  it("explains a rejection with no votes", () => {
    const v = ruleRowsView({ tally: t(0n, 0n, 0n, 0n), bonded: 1000n, params, expedited: false, status: "PROPOSAL_STATUS_REJECTED" });
    expect(v.checks[0]).toMatchObject({ state: "bad", answer: "No: no votes were cast" });
    expect(v.summary).toBe("Rejected: not enough stake voted. It needed 33.4%; no votes were cast.");
  });

  it("flags a veto above its threshold", () => {
    const v = ruleRowsView({ tally: t(10n, 0n, 50n, 0n), bonded: 100n, params, expedited: false, status: OPEN });
    expect(v.checks[2].state).toBe("bad");
  });
});
