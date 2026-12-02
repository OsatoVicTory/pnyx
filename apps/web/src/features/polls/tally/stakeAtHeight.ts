/**
 * A voter's bonded stake at a block height: the sum of their delegations,
 * read with the x-cosmos-block-height header. A height the node no longer
 * keeps answers HTTP 500 with code 38; the caller then falls back to now.
 */
import { evmToQor } from "@qorechain/sdk";

import { RestError, restGet } from "../../../chain/rest";

export type StakeRead = { stake: bigint; atHeight: boolean };

interface Delegations {
  delegation_responses: { balance?: { denom: string; amount: string } }[];
  pagination?: { next_key: string | null };
}

export function sumDelegations(body: Delegations): bigint {
  return body.delegation_responses.reduce(
    (sum, d) => (d.balance?.denom === "uqor" ? sum + BigInt(d.balance.amount) : sum),
    0n,
  );
}

export function isPrunedHeight(err: unknown): boolean {
  return err instanceof RestError && err.status === 500 && err.code === 38;
}

export async function stakeOf(evmAddress: string, height: bigint, fetchImpl?: typeof fetch): Promise<StakeRead> {
  const path = `/cosmos/staking/v1beta1/delegations/${evmToQor(evmAddress)}?pagination.limit=200`;
  try {
    return { stake: sumDelegations(await restGet<Delegations>(path, { height, fetchImpl })), atHeight: true };
  } catch (err) {
    if (!isPrunedHeight(err)) throw err;
    return { stake: sumDelegations(await restGet<Delegations>(path, { fetchImpl })), atHeight: false };
  }
}
