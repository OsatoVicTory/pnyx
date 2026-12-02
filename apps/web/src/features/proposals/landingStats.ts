/** Numbers for the landing band, computed from the proposals the chain returns. */
import type { Proposal, Tally } from "./govRest";

export interface LandingStats {
  count: number;
  open: Proposal[];
  rejected: number;
  rejectedNoVotes: number;
  passed: number;
  lastClosed: Proposal | null;
  /** The open proposal closing soonest, else the most recently closed one. */
  featured: Proposal | null;
}

const endOf = (p: Proposal) => (p.votingEndTime ? new Date(p.votingEndTime).getTime() : 0);

function isZero(t: Tally | null | undefined): boolean {
  return !t || t.yes + t.no + t.veto + t.abstain === 0n;
}

export function landingStats(proposals: Proposal[], tallies: Map<string, Tally | null>): LandingStats {
  const open = proposals.filter((p) => p.status === "PROPOSAL_STATUS_VOTING_PERIOD").sort((a, b) => endOf(a) - endOf(b));
  const closed = proposals
    .filter((p) => p.status === "PROPOSAL_STATUS_PASSED" || p.status === "PROPOSAL_STATUS_REJECTED" || p.status === "PROPOSAL_STATUS_FAILED")
    .sort((a, b) => endOf(b) - endOf(a));
  const rejected = closed.filter((p) => p.status === "PROPOSAL_STATUS_REJECTED");
  return {
    count: proposals.length,
    open,
    rejected: rejected.length,
    rejectedNoVotes: rejected.filter((p) => isZero(tallies.get(p.id.toString()) ?? p.finalTally)).length,
    passed: closed.filter((p) => p.status === "PROPOSAL_STATUS_PASSED").length,
    lastClosed: closed[0] ?? null,
    featured: open[0] ?? closed[0] ?? null,
  };
}
