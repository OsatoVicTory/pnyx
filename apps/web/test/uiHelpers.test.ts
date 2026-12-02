import { describe, expect, it } from "vitest";

import { explorerTx } from "../src/chain/explorer";
import { isDemoAccount } from "../src/config/demoAccounts";
import { landingStats } from "../src/features/proposals/landingStats";
import { messageLabel, messagesSummary } from "../src/features/proposals/messageLabels";
import type { Proposal } from "../src/features/proposals/govRest";
import { pollFormProblem } from "../src/features/polls/pollForm";
import { DISPLAY_OPTIONS } from "../src/features/voting/voteOptions";
import { duration, qorAmount, ruleLabel, shareLabel } from "../src/ui/format";
import { CONTRACT_MESSAGES } from "../src/ui/refusals";

describe("explorer links", () => {
  it("always name the testnet", () => {
    expect(explorerTx("0xabcdef" + "0".repeat(58))).toBe(`https://explore.qore.network/tx/ABCDEF${"0".repeat(58)}?network=testnet`);
    expect(() => explorerTx("not-a-hash")).toThrow();
  });
});

describe("vote options", () => {
  it("show Yes, No, No with veto, Abstain and map to the chain's numbers", () => {
    expect(DISPLAY_OPTIONS.map((o) => [o.label, o.value])).toEqual([
      ["Yes", 1],
      ["No", 3],
      ["No with veto", 4],
      ["Abstain", 2],
    ]);
  });
});

describe("formatting", () => {
  it("formats amounts and shares", () => {
    expect(qorAmount(338_170_843_701_690_763n)).toBe("338.17 billion QOR");
    expect(qorAmount(1_000_000n)).toBe("1 QOR");
    expect(qorAmount(10_000_000n)).toBe("10 QOR");
    expect(shareLabel(0)).toBe("0%");
    expect(shareLabel(0.0000001)).toBe("< 0.01%");
    expect(shareLabel(0.997)).toBe("99.7%");
    expect(shareLabel(0.99999)).toBe("99.9%");
    expect(ruleLabel(0.334)).toBe("33.4%");
    expect(duration(2 * 3_600_000 + 14 * 60_000)).toBe("2 h 14 min");
  });
});

describe("message labels", () => {
  it("label known types and leave unknown ones raw", () => {
    expect(messageLabel("/cosmwasm.wasm.v1.MsgStoreCode").label).toBe("Stores a smart contract's code");
    expect(messageLabel("/x.y.MsgSomethingNew").label).toBeNull();
    expect(messagesSummary([])).toBe("Text only: no on-chain change");
  });
});

describe("demo accounts", () => {
  it("match in either address form", () => {
    expect(isDemoAccount("0x0d333544693e335165a771ada98c9afac3860367")).toBe(true);
    expect(isDemoAccount("qor1p5en23rf8ce4zed8wxk6nry6ltpcvqm8u5md8a")).toBe(true);
    expect(isDemoAccount("qor1nhh5zsnhyag9f06ct6hpe34yk2m8xputtw4t63")).toBe(false);
  });
});

const prop = (id: number, status: string, end: string, zero = true): Proposal => ({
  id: BigInt(id),
  status,
  title: `#${id}`,
  summary: "",
  votingEndTime: end,
  messageTypes: [],
  expedited: false,
  failedReason: "",
  finalTally: { yes: zero ? 0n : 5n, no: 0n, veto: 0n, abstain: 0n },
  proposer: "",
  submitTime: null,
  votingStartTime: null,
});

describe("landing stats", () => {
  it("counts rejections with no votes and features the open proposal closing soonest", () => {
    const ps = [
      prop(5, "PROPOSAL_STATUS_VOTING_PERIOD", "2026-12-02T18:00:00Z"),
      prop(4, "PROPOSAL_STATUS_VOTING_PERIOD", "2026-12-02T17:00:00Z"),
      prop(3, "PROPOSAL_STATUS_PASSED", "2026-12-02T10:00:00Z", false),
      prop(2, "PROPOSAL_STATUS_REJECTED", "2026-12-02T09:00:00Z"),
      prop(1, "PROPOSAL_STATUS_REJECTED", "2026-12-02T08:00:00Z", false),
    ];
    const s = landingStats(ps, new Map());
    expect(s.featured?.id).toBe(4n);
    expect(s.rejected).toBe(2);
    expect(s.rejectedNoVotes).toBe(1);
    expect(s.passed).toBe(1);
    expect(s.lastClosed?.id).toBe(3n);
  });

  it("features the last closed proposal when nothing is open", () => {
    const s = landingStats([prop(3, "PROPOSAL_STATUS_PASSED", "2026-12-02T10:00:00Z", false)], new Map());
    expect(s.open).toHaveLength(0);
    expect(s.featured?.id).toBe(3n);
  });
});

describe("poll form", () => {
  it("uses the contract's own refusal wording", () => {
    expect(pollFormProblem("Q?", ["Yes"])).toBe(CONTRACT_MESSAGES.TooFewOptions);
    expect(pollFormProblem("Q?", ["a", "b", "c", "d", "e", "f", "g", "h", "i"])).toBe(CONTRACT_MESSAGES.TooManyOptions);
    expect(pollFormProblem("Q?", ["Yes", "x".repeat(61)])).toBe(CONTRACT_MESSAGES.TextTooLong);
    expect(pollFormProblem("Q?", ["Yes", "No"])).toBeNull();
  });
});
