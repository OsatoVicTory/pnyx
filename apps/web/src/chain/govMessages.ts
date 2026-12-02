/**
 * Governance messages for QoreX, built with @qorechain/sdk and encoded to the
 * protobuf bytes QoreX signs exactly as given.
 */
import { gov, qorechainRegistry } from "@qorechain/sdk";

import type { NativeMessage } from "../pq/qorex";

export const VOTE_OPTIONS = [
  { value: 1, label: "Yes" },
  { value: 2, label: "Abstain" },
  { value: 3, label: "No" },
  { value: 4, label: "No with veto" },
] as const;

export type VoteOption = (typeof VOTE_OPTIONS)[number]["value"];

/** 10 QOR, the testnet's minimum deposit. */
export const TEXT_PROPOSAL_DEPOSIT_UQOR = "10000000";
export const MAX_TITLE_BYTES = 140;
export const MAX_SUMMARY_BYTES = 2000;

const registry = qorechainRegistry();

function encode(obj: { typeUrl: string; value: unknown }): NativeMessage {
  return { typeUrl: obj.typeUrl, value: registry.encode(obj) };
}

export function voteMessage(proposalId: bigint, voter: string, option: VoteOption): NativeMessage {
  if (!VOTE_OPTIONS.some((o) => o.value === option)) throw new Error("Pick yes, abstain, no or no with veto");
  return encode(gov.vote({ proposalId, voter, option, metadata: "" }));
}

function byteLength(s: string): number {
  return new TextEncoder().encode(s).length;
}

export function textProposalMessage(proposer: string, title: string, summary: string): NativeMessage {
  const t = title.trim();
  const s = summary.trim();
  if (byteLength(t) === 0 || byteLength(t) > MAX_TITLE_BYTES) throw new Error(`The title must be 1 to ${MAX_TITLE_BYTES} bytes`);
  if (byteLength(s) === 0 || byteLength(s) > MAX_SUMMARY_BYTES) throw new Error(`The summary must be 1 to ${MAX_SUMMARY_BYTES} bytes`);
  return encode(
    gov.submitProposal({
      messages: [],
      initialDeposit: [{ denom: "uqor", amount: TEXT_PROPOSAL_DEPOSIT_UQOR }],
      proposer,
      metadata: "",
      title: t,
      summary: s,
      expedited: false,
    }),
  );
}

/** Decodes bytes back, for tests and for showing what will be signed. */
export function decodeMessage(msg: NativeMessage): unknown {
  return registry.decode({ typeUrl: msg.typeUrl, value: msg.value });
}
