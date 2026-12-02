import { describe, expect, it } from "vitest";

import { decodeMessage, textProposalMessage, voteMessage } from "../src/chain/govMessages";

const VOTER = "qor1p5en23rf8ce4zed8wxk6nry6ltpcvqm8u5md8a";

describe("governance messages", () => {
  it("encodes a vote that decodes back unchanged", () => {
    const msg = voteMessage(67n, VOTER, 3);
    expect(msg.typeUrl).toBe("/cosmos.gov.v1.MsgVote");
    expect(msg.value).toBeInstanceOf(Uint8Array);
    expect(decodeMessage(msg)).toMatchObject({ proposalId: 67n, voter: VOTER, option: 3, metadata: "" });
  });

  it("refuses an option outside 1 to 4", () => {
    expect(() => voteMessage(1n, VOTER, 0 as never)).toThrow();
    expect(() => voteMessage(1n, VOTER, 5 as never)).toThrow();
  });

  it("encodes a text proposal with a 10 QOR deposit and no messages", () => {
    const msg = textProposalMessage(VOTER, " Fund a meetup ", "Details");
    expect(msg.typeUrl).toBe("/cosmos.gov.v1.MsgSubmitProposal");
    expect(decodeMessage(msg)).toMatchObject({
      messages: [],
      initialDeposit: [{ denom: "uqor", amount: "10000000" }],
      proposer: VOTER,
      title: "Fund a meetup",
      summary: "Details",
      expedited: false,
    });
  });

  it("refuses empty or oversized titles and summaries", () => {
    expect(() => textProposalMessage(VOTER, "", "s")).toThrow(/title/);
    expect(() => textProposalMessage(VOTER, "t".repeat(141), "s")).toThrow(/title/);
    expect(() => textProposalMessage(VOTER, "t", "s".repeat(2001))).toThrow(/summary/);
  });
});
