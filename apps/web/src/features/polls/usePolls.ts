/** The newest polls (up to 20) read from the Polls contract. */
import { useEffect, useState } from "react";
import { usePublicClient } from "wagmi";

import { POLLS_ADDRESS, pollsAbi } from "../../chain/generated/contracts";
import { refusalMessage } from "../../ui/refusals";

export interface PollRow {
  id: bigint;
  creator: string;
  question: string;
  options: string[];
  endTime: bigint;
  voters: number;
  /** Index of the option with the most accounts, or null with no votes. */
  leadingByAccounts: number | null;
}

export function usePolls(limit = 20) {
  const client = usePublicClient();
  const [polls, setPolls] = useState<PollRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!client) return;
    let live = true;
    (async () => {
      const count = await client.readContract({ address: POLLS_ADDRESS, abi: pollsAbi, functionName: "pollCount" });
      const ids: bigint[] = [];
      for (let id = count; id >= 1n && ids.length < limit; id--) ids.push(id);
      const rows = await Promise.all(
        ids.map(async (id) => {
          const [creator, question, options, endTime] = await client.readContract({
            address: POLLS_ADDRESS,
            abi: pollsAbi,
            functionName: "getPoll",
            args: [id],
          });
          const [voters, choices] = await client.readContract({
            address: POLLS_ADDRESS,
            abi: pollsAbi,
            functionName: "votesOf",
            args: [id],
          });
          const counts = options.map((_, i) => choices.filter((c) => Number(c) === i).length);
          const max = Math.max(0, ...counts);
          return {
            id,
            creator,
            question,
            options: [...options],
            endTime: BigInt(endTime),
            voters: voters.length,
            leadingByAccounts: max === 0 ? null : counts.indexOf(max),
          };
        }),
      );
      if (live) setPolls(rows);
    })().catch((err) => live && setError(refusalMessage(err)));
    return () => {
      live = false;
    };
  }, [client, limit]);

  return { polls, error };
}
