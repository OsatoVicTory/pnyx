import { describe, expect, it } from "vitest";

import { QorexError } from "../src/pq/qorex";
import { CONTRACT_MESSAGES, refusalMessage } from "../src/ui/refusals";
import { pollsAbi } from "../src/chain/generated/contracts";

// A viem contract error carries the decoded custom error a few causes deep.
const contractError = (errorName: string) => ({ shortMessage: "reverted", cause: { cause: { data: { errorName } } } });

describe("refusal messages", () => {
  it("covers every custom error in the Polls ABI", () => {
    const names = pollsAbi.filter((x) => x.type === "error").map((x) => (x as { name: string }).name);
    for (const name of names) expect(CONTRACT_MESSAGES[name], name).toBeTruthy();
  });

  it("uses the flow's wording", () => {
    expect(refusalMessage(contractError("PossessionNotProven"))).toBe(
      "Only accounts with a post-quantum key can vote in polls. Send one transaction from QoreX first.",
    );
    expect(refusalMessage(contractError("PollClosed"))).toBe("This poll has ended.");
    expect(refusalMessage(contractError("BadOption"))).toBe("Pick one of the poll's options.");
    expect(refusalMessage(contractError("DailyPollLimit"))).toBe("You've created 5 polls today. Try again tomorrow.");
    expect(refusalMessage(contractError("Expired"))).toBe("This signed vote has expired. Sign it again.");
    expect(refusalMessage(contractError("BadSignature"))).toBe("This vote isn't signed by the voter's post-quantum key.");
    expect(refusalMessage(new QorexError("declined", "x"))).toBe("You declined in QoreX. Your vote wasn't sent.");
    expect(refusalMessage(new QorexError("refused", "x"))).toBe(
      "QoreX wouldn't send this proposal from a website. Open QoreX to submit it.",
    );
  });

  it("never shows raw errors", () => {
    expect(refusalMessage(new Error("0xdeadbeef internal"))).toBe("Something went wrong. Nothing was recorded. Try again.");
    expect(refusalMessage({ shortMessage: "User rejected the request." })).toBe("You declined in QoreX. Your vote wasn't sent.");
  });
});
