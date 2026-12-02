/** Votes on a governance proposal through QoreX, which shows the decoded vote. */
import { voteMessage, type VoteOption } from "../../chain/govMessages";
import { sendNative } from "../../pq/qorex";

export function castGovVote(proposalId: bigint, voter: string, option: VoteOption): Promise<string> {
  return sendNative([voteMessage(proposalId, voter, option)], "pnyx:vote", 300_000);
}
