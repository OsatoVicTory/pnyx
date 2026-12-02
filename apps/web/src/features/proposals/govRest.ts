/** Governance reads from QoreChain REST. */
import { restGet } from "../../chain/rest";

export interface Tally {
  yes: bigint;
  abstain: bigint;
  no: bigint;
  veto: bigint;
}

export interface Proposal {
  id: bigint;
  status: string;
  title: string;
  summary: string;
  votingEndTime: string | null;
  messageTypes: string[];
  expedited: boolean;
  failedReason: string;
  finalTally: Tally | null;
  proposer: string;
  submitTime: string | null;
  votingStartTime: string | null;
}

export interface TallyParams {
  quorum: number;
  threshold: number;
  vetoThreshold: number;
  /** The pass threshold for expedited proposals. */
  expeditedThreshold: number;
}

interface RawTally {
  yes_count?: string;
  abstain_count?: string;
  no_count?: string;
  no_with_veto_count?: string;
}

interface RawProposal {
  id: string;
  status: string;
  title?: string;
  summary?: string;
  voting_end_time?: string | null;
  messages?: { "@type"?: string }[];
  expedited?: boolean;
  failed_reason?: string;
  final_tally_result?: RawTally | null;
  proposer?: string;
  submit_time?: string | null;
  voting_start_time?: string | null;
}

export function parseTally(t: RawTally | null | undefined): Tally | null {
  if (!t) return null;
  return {
    yes: BigInt(t.yes_count ?? "0"),
    abstain: BigInt(t.abstain_count ?? "0"),
    no: BigInt(t.no_count ?? "0"),
    veto: BigInt(t.no_with_veto_count ?? "0"),
  };
}

export function parseProposal(p: RawProposal): Proposal {
  return {
    id: BigInt(p.id),
    status: p.status,
    title: p.title ?? "",
    summary: p.summary ?? "",
    votingEndTime: p.voting_end_time ?? null,
    messageTypes: (p.messages ?? []).map((m) => m["@type"] ?? "unknown"),
    expedited: p.expedited === true,
    failedReason: p.failed_reason ?? "",
    finalTally: parseTally(p.final_tally_result),
    proposer: p.proposer ?? "",
    submitTime: p.submit_time ?? null,
    votingStartTime: p.voting_start_time ?? null,
  };
}

export async function listProposals(votingOnly: boolean): Promise<Proposal[]> {
  const status = votingOnly ? "&proposal_status=PROPOSAL_STATUS_VOTING_PERIOD" : "";
  const body = await restGet<{ proposals: RawProposal[] }>(
    `/cosmos/gov/v1/proposals?pagination.limit=20&pagination.reverse=true${status}`,
  );
  return body.proposals.map(parseProposal);
}

export async function getProposal(id: bigint): Promise<Proposal> {
  const body = await restGet<{ proposal: RawProposal }>(`/cosmos/gov/v1/proposals/${id}`);
  return parseProposal(body.proposal);
}

export async function liveTally(id: bigint): Promise<Tally> {
  const body = await restGet<{ tally: RawTally }>(`/cosmos/gov/v1/proposals/${id}/tally`);
  return parseTally(body.tally) as Tally;
}

export async function bondedTokens(): Promise<bigint> {
  const body = await restGet<{ pool: { bonded_tokens: string } }>("/cosmos/staking/v1beta1/pool");
  return BigInt(body.pool.bonded_tokens);
}

export async function tallyParams(): Promise<TallyParams> {
  const body = await restGet<{
    params?: { quorum: string; threshold: string; veto_threshold: string; expedited_threshold?: string };
  }>(
    "/cosmos/gov/v1/params/tallying",
  );
  const p = body.params;
  if (!p) throw new Error("The network didn't return its tally rules.");
  return {
    quorum: Number(p.quorum),
    threshold: Number(p.threshold),
    vetoThreshold: Number(p.veto_threshold),
    expeditedThreshold: Number(p.expedited_threshold ?? p.threshold),
  };
}

export interface VotingPeriods {
  /** Seconds a proposal is open for voting. */
  votingSeconds: number;
  /** Seconds an expedited proposal is open. */
  expeditedSeconds: number;
}

function seconds(s: string | undefined): number {
  const n = Number((s ?? "").replace(/s$/, ""));
  return Number.isFinite(n) ? n : 0;
}

/** How long voting lasts, read from the same governance settings. */
export async function votingPeriods(): Promise<VotingPeriods> {
  const body = await restGet<{ params?: { voting_period?: string; expedited_voting_period?: string } }>(
    "/cosmos/gov/v1/params/tallying",
  );
  return { votingSeconds: seconds(body.params?.voting_period), expeditedSeconds: seconds(body.params?.expedited_voting_period) };
}
