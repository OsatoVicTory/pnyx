/** The vote text for this deployment of Polls on the QoreChain testnet. */
import { POLLS_ADDRESS } from "../../chain/generated/contracts";
import { pollVoteText, randomNonce } from "../../pq/texts";

export const EVM_CHAIN_ID = 9800n;
/** How long a signed vote stays valid; the contract allows at most an hour. */
export const SIGNATURE_LIFETIME_SECONDS = 600n;

export interface PreparedVote {
  pollId: bigint;
  option: bigint;
  voter: `0x${string}`;
  nonce: bigint;
  expiry: bigint;
  text: string;
}

export function prepareVote(pollId: bigint, option: bigint, voter: `0x${string}`, chainTime: bigint): PreparedVote {
  const nonce = randomNonce();
  const expiry = chainTime + SIGNATURE_LIFETIME_SECONDS;
  const text = pollVoteText({ chainId: EVM_CHAIN_ID, polls: POLLS_ADDRESS, pollId, option, voter, nonce, expiry });
  return { pollId, option, voter, nonce, expiry, text };
}
