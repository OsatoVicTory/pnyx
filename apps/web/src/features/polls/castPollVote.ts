/**
 * Casts a poll vote: checks the voter can vote, has QoreX sign the vote text
 * with the post-quantum key, simulates the call, then sends it.
 */
import { evmToQor } from "@qorechain/sdk";
import type { PublicClient, WalletClient } from "viem";

import { POLLS_ADDRESS, pollsAbi } from "../../chain/generated/contracts";
import { readKeyStatus } from "../../pq/keyStatus";
import { signText } from "../../pq/qorex";
import { prepareVote } from "./pollVoteText";

export class NotEligibleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotEligibleError";
  }
}

export async function castPollVote(opts: {
  publicClient: PublicClient;
  walletClient: WalletClient;
  nativeAddress: string;
  pollId: bigint;
  option: bigint;
  /** Called once QoreX has signed, before the second prompt (sending). */
  onSigned?: () => void;
}): Promise<`0x${string}`> {
  const { publicClient, walletClient, nativeAddress, pollId, option, onSigned } = opts;
  const voter = walletClient.account?.address;
  if (!voter) throw new NotEligibleError("Connect QoreX on the EVM side first.");
  if (evmToQor(voter) !== nativeAddress) {
    throw new NotEligibleError("QoreX's QoreChain account and EVM account differ. Pick the same account in both.");
  }
  const status = await readKeyStatus(publicClient, voter);
  if (!status.canVote) {
    throw new NotEligibleError(
      "Only accounts with a post-quantum key can vote in polls. Send one transaction from QoreX first.",
    );
  }
  const block = await publicClient.getBlock();
  const vote = prepareVote(pollId, option, voter, block.timestamp);
  const signature = await signText(nativeAddress, vote.text);
  onSigned?.();
  const { request } = await publicClient.simulateContract({
    address: POLLS_ADDRESS,
    abi: pollsAbi,
    functionName: "castVote",
    args: [vote.pollId, vote.option, vote.voter, vote.nonce, vote.expiry, signature],
    account: walletClient.account,
  });
  const hash = await walletClient.writeContract(request);
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error("The vote transaction failed.");
  return hash;
}
