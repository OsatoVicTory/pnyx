/**
 * The proposals overview: the 20 most recent proposals, today's bonded stake,
 * the tally rules and live tallies of the open ones. Open tallies refresh
 * every 15 seconds while the tab is visible.
 */
import { useCallback, useEffect, useRef, useState } from "react";

import {
  bondedTokens,
  listProposals,
  liveTally,
  tallyParams,
  votingPeriods,
  type Proposal,
  type Tally,
  type TallyParams,
  type VotingPeriods,
} from "./govRest";

export interface GovOverview {
  proposals: Proposal[];
  tallies: Map<string, Tally | null>;
  bonded: bigint;
  params: TallyParams;
  periods: VotingPeriods | null;
  readAt: Date;
}

export const REFRESH_MS = 15_000;

export function isOpen(p: Proposal): boolean {
  return p.status === "PROPOSAL_STATUS_VOTING_PERIOD";
}

export function useGovOverview() {
  const [data, setData] = useState<GovOverview | null>(null);
  const [error, setError] = useState<boolean>(false);
  const alive = useRef(true);

  const load = useCallback(async () => {
    try {
      const [proposals, bonded, params, periods] = await Promise.all([
        listProposals(false),
        bondedTokens(),
        tallyParams(),
        votingPeriods().catch(() => null),
      ]);
      const tallies = new Map<string, Tally | null>();
      await Promise.all(
        proposals.map(async (p) => {
          tallies.set(p.id.toString(), isOpen(p) ? await liveTally(p.id).catch(() => p.finalTally) : p.finalTally);
        }),
      );
      if (alive.current) {
        setData({ proposals, tallies, bonded, params, periods, readAt: new Date() });
        setError(false);
      }
    } catch {
      if (alive.current) setError(true);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void load();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    return () => {
      alive.current = false;
      clearInterval(t);
    };
  }, [load]);

  return { data, error, reload: load };
}
