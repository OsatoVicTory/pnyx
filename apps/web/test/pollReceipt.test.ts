import { encodeAbiParameters, encodeEventTopics, encodeFunctionData } from "viem";
import { describe, expect, it } from "vitest";

import { POLLS_ADDRESS, pollsAbi } from "../src/chain/generated/contracts";
import { pollReceiptFromTx } from "../src/features/polls/pollReceipt";

const voter = "0xDDD30b7cD100c03cC4cDF9739E135890e2CBF75d" as const;
const input = encodeFunctionData({
  abi: pollsAbi,
  functionName: "castVote",
  args: [1n, 0n, voter, 1796186742625n, 1796187640n, "0x00"],
});
const votedLog = (option: bigint) => ({
  address: POLLS_ADDRESS,
  topics: encodeEventTopics({ abi: pollsAbi, eventName: "Voted", args: { pollId: 1n, voter } }) as [`0x${string}`, ...`0x${string}`[]],
  data: encodeAbiParameters([{ type: "uint256" }, { type: "bytes32" }], [option, `0x${"11".repeat(32)}`]),
});

describe("poll receipt", () => {
  it("rebuilds the exact signed text from the transaction", () => {
    const r = pollReceiptFromTx(input, [votedLog(0n)]);
    // Same text as the live testnet run's voter A.
    expect(r.text).toBe(
      "pnyx-v1|poll|9800|0x8f15d24510481a8c88acc782f3df3b30c9c23d8e|1|0|0xddd30b7cd100c03cc4cdf9739e135890e2cbf75d|1796186742625|1796187640",
    );
    expect(r.parts.map((p) => p.label)).toEqual(["app", "kind", "chain", "contract", "poll", "option", "voter", "nonce", "expires"]);
    expect(r.voted).toBe(true);
  });

  it("shows no checks without the matching Voted event", () => {
    expect(pollReceiptFromTx(input, []).voted).toBe(false);
    expect(pollReceiptFromTx(input, [votedLog(1n)]).voted).toBe(false);
    expect(pollReceiptFromTx(input, [{ ...votedLog(0n), address: "0x0000000000000000000000000000000000000001" }]).voted).toBe(false);
  });
});
