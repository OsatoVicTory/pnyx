/** Submits a text proposal (no messages, 10 QOR deposit) through QoreX. */
import { textProposalMessage } from "../../chain/govMessages";
import { sendNative } from "../../pq/qorex";

export function submitTextProposal(proposer: string, title: string, summary: string): Promise<string> {
  return sendNative([textProposalMessage(proposer, title, summary)], "pnyx:proposal", 400_000);
}
