/** Reads how an account voted on a proposal, or null if it hasn't. */
import { RestError, restGet } from "../../chain/rest";

interface VoteBody {
  vote: { options: { option: string; weight: string }[] };
}

const LABELS: Record<string, string> = {
  VOTE_OPTION_YES: "Yes",
  VOTE_OPTION_ABSTAIN: "Abstain",
  VOTE_OPTION_NO: "No",
  VOTE_OPTION_NO_WITH_VETO: "No with veto",
};

export async function myVote(proposalId: bigint, voter: string): Promise<string | null> {
  try {
    const body = await restGet<VoteBody>(`/cosmos/gov/v1/proposals/${proposalId}/votes/${voter}`);
    return body.vote.options.map((o) => LABELS[o.option] ?? o.option).join(", ");
  } catch (err) {
    // The node answers an error when the account hasn't voted (or the vote has been pruned after the tally).
    if (err instanceof RestError) return null;
    throw err;
  }
}
