import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { usePublicClient } from "wagmi";

import { POLLS_ADDRESS, pollsAbi } from "../../chain/generated/contracts";
import { Notice } from "../../ui/Notice";
import { refusalMessage } from "../../ui/refusals";

interface PollRow {
  id: bigint;
  question: string;
  endTime: bigint;
}

export function PollsPage() {
  const client = usePublicClient();
  const [polls, setPolls] = useState<PollRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!client) return;
    let live = true;
    (async () => {
      const count = await client.readContract({ address: POLLS_ADDRESS, abi: pollsAbi, functionName: "pollCount" });
      const ids: bigint[] = [];
      for (let id = count; id >= 1n && ids.length < 20; id--) ids.push(id);
      const rows = await Promise.all(
        ids.map(async (id) => {
          const [, question, , endTime] = await client.readContract({
            address: POLLS_ADDRESS,
            abi: pollsAbi,
            functionName: "getPoll",
            args: [id],
          });
          return { id, question, endTime: BigInt(endTime) };
        }),
      );
      if (live) setPolls(rows);
    })().catch((err) => live && setError(refusalMessage(err)));
    return () => {
      live = false;
    };
  }, [client]);

  const now = BigInt(Math.floor(Date.now() / 1000));
  return (
    <section>
      <h1>Community polls</h1>
      <p className="muted">
        Each vote is signed with the voter's post-quantum key and checked on chain. Results are weighted by bonded stake at
        the block the poll was created, with a plain headcount beside them.
      </p>
      <Link className="button" to="/polls/new">
        Create a poll
      </Link>
      {error && <Notice kind="error">{error}</Notice>}
      {!polls && !error && <p className="muted">Loading polls…</p>}
      {polls?.length === 0 && <p className="muted">No polls yet.</p>}
      {polls?.map((p) => (
        <Link key={p.id.toString()} to={`/polls/${p.id}`} style={{ color: "inherit", textDecoration: "none" }}>
          <article className="card">
            <strong>{p.question}</strong>
            <div className="muted">{p.endTime > now ? `Open until ${new Date(Number(p.endTime) * 1000).toLocaleString()}` : "Ended"}</div>
          </article>
        </Link>
      ))}
    </section>
  );
}
