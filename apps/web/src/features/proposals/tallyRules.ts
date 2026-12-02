/**
 * The chain's tally rules (Cosmos SDK x/gov): quorum counts every vote
 * against bonded stake; an all-abstain vote fails; a veto share above the veto
 * threshold fails; otherwise yes must exceed the threshold of non-abstain votes.
 */
import type { Tally, TallyParams } from "./govRest";

export type Outcome = "noQuorum" | "allAbstain" | "vetoed" | "passes" | "fails";

export interface TallyView {
  total: bigint;
  turnout: number;
  quorumMet: boolean;
  yesShare: number;
  vetoShare: number;
  outcome: Outcome;
}

function ratio(a: bigint, b: bigint): number {
  if (b === 0n) return 0;
  // Six decimal places is plenty for display and comparisons against 0.334 or 0.5.
  return Number((a * 1_000_000n) / b) / 1_000_000;
}

export function evaluateTally(t: Tally, bonded: bigint, params: TallyParams, expedited = false): TallyView {
  const threshold = expedited ? params.expeditedThreshold : params.threshold;
  const total = t.yes + t.abstain + t.no + t.veto;
  const turnout = ratio(total, bonded);
  const nonAbstain = total - t.abstain;
  const yesShare = ratio(t.yes, nonAbstain);
  const vetoShare = ratio(t.veto, total);
  const quorumMet = bonded > 0n && turnout >= params.quorum;
  let outcome: Outcome;
  if (!quorumMet) outcome = "noQuorum";
  else if (nonAbstain === 0n) outcome = "allAbstain";
  else if (vetoShare > params.vetoThreshold) outcome = "vetoed";
  else if (yesShare > threshold) outcome = "passes";
  else outcome = "fails";
  return { total, turnout, quorumMet, yesShare, vetoShare, outcome };
}

export const OUTCOME_TEXT: Record<Outcome, string> = {
  noQuorum: "Not enough of the bonded stake has voted yet.",
  allAbstain: "Everyone who voted abstained, so it fails.",
  vetoed: "Vetoed: too many voted no with veto.",
  passes: "On track to pass.",
  fails: "On track to fail.",
};
