/**
 * What the rule rows show, computed from a tally. Each row uses the chain's
 * own denominator: turnout is all votes over bonded stake (quorum), the
 * decision is Yes over Yes + No + No with veto (pass threshold), and the
 * veto is No with veto over all votes. For closed proposals the verdict is
 * the chain's status, never a recomputation.
 */
import { qorAmount, ruleLabel, shareLabel } from "../../ui/format";
import type { Tally, TallyParams } from "./govRest";

export type OptionKey = "yes" | "no" | "veto" | "abstain";

/** Display order everywhere: Yes, No, No with veto, Abstain. */
export const OPTION_ORDER: { key: OptionKey; label: string }[] = [
  { key: "yes", label: "Yes" },
  { key: "no", label: "No" },
  { key: "veto", label: "No with veto" },
  { key: "abstain", label: "Abstain" },
];

export interface Segment {
  key: OptionKey;
  label: string;
  amount: bigint;
  /** Share of the row's denominator, 0 to 1. */
  share: number;
  /** Text for the share that never reads "0%" for a non-zero amount. */
  shareText: string;
}

export type CheckState = "ok" | "bad" | "pending" | "unknown";

export interface CheckLine {
  question: string;
  answer: string;
  state: CheckState;
}

export interface RuleRowsView {
  open: boolean;
  total: bigint;
  turnout: Segment[];
  turnoutShare: number;
  turnoutText: string;
  quorum: number;
  decision: Segment[];
  /** Yes + No + No with veto. */
  decisive: bigint;
  yesShare: number;
  threshold: number;
  vetoShare: number;
  vetoThreshold: number;
  checks: CheckLine[];
  summary: string;
}

function ratio(a: bigint, b: bigint): number {
  if (b === 0n) return 0;
  return Number((a * 1_000_000_000n) / b) / 1_000_000_000;
}

function segments(t: Tally, keys: OptionKey[], denominator: bigint): Segment[] {
  return OPTION_ORDER.filter((o) => keys.includes(o.key)).map((o) => {
    const amount = t[o.key];
    const share = ratio(amount, denominator);
    return { key: o.key, label: o.label, amount, share, shareText: shareLabel(share, amount > 0n) };
  });
}

export interface RuleRowsInput {
  tally: Tally;
  bonded: bigint;
  params: TallyParams;
  expedited: boolean;
  /** The chain's status, e.g. PROPOSAL_STATUS_PASSED. */
  status: string;
}

export function ruleRowsView({ tally, bonded, params, expedited, status }: RuleRowsInput): RuleRowsView {
  const open = status === "PROPOSAL_STATUS_VOTING_PERIOD";
  const threshold = expedited ? params.expeditedThreshold : params.threshold;
  const total = tally.yes + tally.no + tally.veto + tally.abstain;
  const decisive = tally.yes + tally.no + tally.veto;
  const turnoutShare = ratio(total, bonded);
  const yesShare = ratio(tally.yes, decisive);
  const vetoShare = ratio(tally.veto, total);
  const turnoutText = shareLabel(turnoutShare, total > 0n);
  const q = ruleLabel(params.quorum);
  const th = ruleLabel(threshold);
  const vt = ruleLabel(params.vetoThreshold);

  const checks: CheckLine[] = [];
  // 1. Quorum. Live for open proposals; for closed ones only the chain's verdict is known.
  if (open) {
    const met = bonded > 0n && turnoutShare >= params.quorum;
    checks.push({
      question: "Enough stake voted?",
      answer: met ? `Yes (${turnoutText} of ${q} needed)` : `Not yet (${turnoutText} of ${q} needed)`,
      state: met ? "ok" : "pending",
    });
  } else if (status === "PROPOSAL_STATUS_PASSED") {
    checks.push({ question: "Enough stake voted?", answer: "Yes, when voting closed", state: "ok" });
  } else if (total === 0n) {
    checks.push({ question: "Enough stake voted?", answer: "No: no votes were cast", state: "bad" });
  } else {
    checks.push({ question: "Enough stake voted?", answer: "The chain decided this with the stake at the time", state: "unknown" });
  }
  // 2. Majority.
  if (decisive === 0n) {
    checks.push({ question: "More Yes than No?", answer: total === 0n ? "No votes yet" : "No one voted Yes or No", state: open ? "pending" : "bad" });
  } else {
    const passes = yesShare > threshold;
    checks.push({
      question: "More Yes than No?",
      answer: `${passes ? "Yes" : "No"} (${shareLabel(yesShare, tally.yes > 0n)} of Yes/No votes; needs more than ${th})`,
      state: passes ? "ok" : open ? "pending" : "bad",
    });
  }
  // 3. Veto.
  const vetoed = total > 0n && vetoShare > params.vetoThreshold;
  checks.push({
    question: "Vetoed?",
    answer: vetoed
      ? `Yes (${shareLabel(vetoShare)} No with veto; it fails above ${vt})`
      : tally.veto > 0n
        ? `No (${shareLabel(vetoShare, true)} No with veto; it fails above ${vt})`
        : "No",
    state: vetoed ? "bad" : "ok",
  });

  let summary: string;
  if (open) {
    summary =
      total === 0n
        ? `No votes yet. It needs ${q} of staked QOR (about ${qorAmount((bonded * BigInt(Math.round(params.quorum * 1000))) / 1000n)}) to vote.`
        : `${turnoutText} of staked QOR has voted so far; it needs ${q}. ${shareLabel(yesShare, tally.yes > 0n)} of Yes/No votes are Yes.`;
  } else if (status === "PROPOSAL_STATUS_PASSED") {
    summary = `Passed. ${decisive > 0n ? `${shareLabel(yesShare, tally.yes > 0n)} of Yes/No votes were Yes.` : ""} Turnout is shown against today's staked QOR.`;
  } else if (status === "PROPOSAL_STATUS_REJECTED" && total === 0n) {
    summary = `Rejected: not enough stake voted. It needed ${q}; no votes were cast.`;
  } else if (vetoed && !open) {
    summary = `Rejected and the deposit was burned: more than ${vt} voted No with veto.`;
  } else {
    summary = `${status === "PROPOSAL_STATUS_REJECTED" ? "Rejected" : "Closed"}. Turnout is shown against today's staked QOR.`;
  }

  return {
    open,
    total,
    turnout: segments(tally, ["yes", "no", "veto", "abstain"], bonded),
    turnoutShare,
    turnoutText,
    quorum: params.quorum,
    decision: segments(tally, ["yes", "no", "veto"], decisive),
    decisive,
    yesShare,
    threshold,
    vetoShare,
    vetoThreshold: params.vetoThreshold,
    checks,
    summary: summary.replace(/\s+/g, " ").trim(),
  };
}
