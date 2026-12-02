/**
 * Rebuilds a poll vote's receipt from its transaction: the arguments of the
 * castVote call give back the exact text the voter signed, and the Voted
 * event proves the contract's checks passed (it reverts on any failure).
 */
import { decodeEventLog, decodeFunctionData, type Hex, type Log } from "viem";

import { POLLS_ADDRESS, pollsAbi } from "../../chain/generated/contracts";
import { pollVoteText } from "../../pq/texts";
import { EVM_CHAIN_ID } from "./pollVoteText";

export interface SignedPart {
  value: string;
  label: string;
}

export interface PollReceiptData {
  pollId: bigint;
  option: bigint;
  voter: string;
  text: string;
  parts: SignedPart[];
  /** True only when the transaction's logs hold the Polls contract's Voted event for this vote. */
  voted: boolean;
}

const LABELS = ["app", "kind", "chain", "contract", "poll", "option", "voter", "nonce", "expires"];

export function pollReceiptFromTx(input: Hex, logs: Pick<Log, "address" | "data" | "topics">[]): PollReceiptData {
  const call = decodeFunctionData({ abi: pollsAbi, data: input });
  if (call.functionName !== "castVote") throw new Error("This transaction isn't a poll vote.");
  const [pollId, option, voter, nonce, expiry] = call.args;
  const text = pollVoteText({ chainId: EVM_CHAIN_ID, polls: POLLS_ADDRESS, pollId, option, voter, nonce, expiry });
  const parts = text.split("|").map((value, i) => ({ value, label: LABELS[i] ?? "" }));
  const voted = logs.some((l) => {
    if (l.address.toLowerCase() !== POLLS_ADDRESS.toLowerCase()) return false;
    try {
      const ev = decodeEventLog({ abi: pollsAbi, data: l.data, topics: l.topics as [Hex, ...Hex[]] });
      if (ev.eventName !== "Voted") return false;
      const a = ev.args as { pollId: bigint; voter: string; option: bigint };
      return a.pollId === pollId && a.voter.toLowerCase() === voter.toLowerCase() && a.option === option;
    } catch {
      return false;
    }
  });
  return { pollId, option, voter, text, parts, voted };
}
