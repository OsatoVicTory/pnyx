import { useEffect, useState } from "react";

import { useNative } from "../../app/Layout";
import { VOTE_OPTIONS, type VoteOption } from "../../chain/govMessages";
import { Notice } from "../../ui/Notice";
import { refusalMessage } from "../../ui/refusals";
import { castGovVote } from "./castGovVote";
import { myVote } from "./myVote";

export function VoteButtons({ proposalId }: { proposalId: bigint }) {
  const { address, connect } = useNative();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [mine, setMine] = useState<string | null>(null);

  useEffect(() => {
    if (!address) return;
    myVote(proposalId, address).then(setMine).catch(() => setMine(null));
  }, [address, proposalId]);

  async function vote(option: VoteOption) {
    setBusy(true);
    setResult(null);
    try {
      const voter = address ?? (await connect());
      if (!voter) return;
      const hash = await castGovVote(proposalId, voter, option);
      setResult({ kind: "success", text: `Vote sent (transaction ${hash}).` });
      setMine((await myVote(proposalId, voter)) ?? VOTE_OPTIONS.find((o) => o.value === option)?.label ?? null);
    } catch (err) {
      setResult({ kind: "error", text: refusalMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>Your vote</h2>
      {mine && <Notice kind="success">You voted {mine}.</Notice>}
      <div className="row">
        {VOTE_OPTIONS.map((o) => (
          <button key={o.value} disabled={busy} onClick={() => void vote(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
      <p className="muted">QoreX shows the decoded vote and signs it with your post-quantum key.</p>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
    </div>
  );
}
